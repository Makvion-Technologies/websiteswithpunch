import dns from "node:dns";
import net from "node:net";
import tls from "node:tls";
import https from "node:https";
import { guardedLookup, isBlockedIp } from "@/lib/net-guard";
import { probeOnce } from "@/lib/safe-request";
import { diagnosisFor, httpStatusDiagnosis, type DiagCode, type DiagFacts, type Diagnosis } from "./diagnosis";

/**
 * Works out WHY a site can't be loaded by walking the same path a browser does: DNS, then a TCP
 * connection, then the TLS handshake and certificate, then the HTTP answer. Runs on the Node
 * runtime (raw sockets and the DNS resolver are available there). Probes are injectable so every
 * branch is unit tested without a network. Every connection goes only to public addresses.
 */

export type ResolveResult =
  | { ok: true; ips: string[]; cname: string | null }
  | { ok: false; kind: "nxdomain" | "nodata" | "servfail" | "timeout" | "blocked"; cname: string | null };

export type TlsProbe =
  | { kind: "ok"; authError: string | null; validFrom: string | null; expiresAt: string | null; altNames: string[]; issuer: string | null; protocol: string | null }
  | { kind: "refused" }
  | { kind: "timeout" }
  | { kind: "unreachable" }
  /** TCP connected, then the server closed the connection during the handshake without a certificate. */
  | { kind: "handshake_closed" }
  /** Port 443 answered with plain HTTP, not TLS. */
  | { kind: "plain_http" }
  | { kind: "protocol" }
  | { kind: "handshake_timeout" }
  | { kind: "handshake"; reason: string };

export type HttpProbe = { status: number } | { error: "refused" | "timeout" | "reset" | "other" };

export type Probes = {
  resolve(host: string): Promise<ResolveResult>;
  tls(ip: string, host: string, timeoutMs: number): Promise<TlsProbe>;
  http(host: string, timeoutMs: number): Promise<HttpProbe>;
  /** HTTPS GET on 443 that accepts any certificate, to see whether the server answers over HTTPS at all. */
  https?(host: string, timeoutMs: number): Promise<HttpProbe>;
};

export type HostDiagnosis = {
  diagnosis: Diagnosis;
  /** Plain HTTP status on port 80 (null: not probed or no answer). */
  httpStatus: number | null;
  /** HTTPS status on port 443 ignoring certificate trust (null: not probed or no answer). */
  httpsStatus: number | null;
};

const DNS_TIMEOUT_MS = 2500;
const CONNECT_TIMEOUT_MS = 5000;
const MAX_ADDRS = 3;

/* ---------- DNS ---------- */

type Codes = { code?: string };
const codeOf = (e: unknown) => (e as Codes)?.code ?? "";

type Lookup = { a: string[]; aaaa: string[]; cname: string | null; errors: string[] };

async function systemLookup(host: string): Promise<Lookup> {
  const r = new dns.promises.Resolver({ timeout: DNS_TIMEOUT_MS, tries: 1 });
  const [a, aaaa, cname] = await Promise.allSettled([r.resolve4(host), r.resolve6(host), r.resolveCname(host)]);
  return {
    a: a.status === "fulfilled" ? a.value : [],
    aaaa: aaaa.status === "fulfilled" ? aaaa.value : [],
    cname: cname.status === "fulfilled" ? cname.value[0] ?? null : null,
    errors: [a, aaaa].flatMap((x) => (x.status === "rejected" ? [codeOf(x.reason)] : [])),
  };
}

type Doh = { Status?: number; Answer?: { type: number; data: string }[] };

/** DNS over HTTPS, used only as a second opinion when the system resolver itself timed out. */
async function dohLookup(host: string): Promise<Lookup | null> {
  const ask = async (type: "A" | "AAAA"): Promise<Doh | null> => {
    try {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(3000),
      });
      return res.ok ? ((await res.json()) as Doh) : null;
    } catch {
      return null;
    }
  };
  const [a, aaaa] = await Promise.all([ask("A"), ask("AAAA")]);
  if (!a && !aaaa) return null;
  const pick = (d: Doh | null, type: number) => (d?.Answer ?? []).filter((x) => x.type === type).map((x) => x.data);
  const errors = [a, aaaa].map((d) => (!d ? "EUNKNOWN" : d.Status === 3 ? "ENOTFOUND" : d.Status === 2 ? "ESERVFAIL" : "ENODATA"));
  return {
    a: pick(a, 1),
    aaaa: pick(aaaa, 28),
    cname: pick(a, 5)[0] ?? pick(aaaa, 5)[0] ?? null,
    errors,
  };
}

function toResult(l: Lookup): ResolveResult {
  const ips = [...l.a, ...l.aaaa];
  if (ips.length) {
    return ips.some((ip) => isBlockedIp(ip)) ? { ok: false, kind: "blocked", cname: l.cname } : { ok: true, ips, cname: l.cname };
  }
  if (l.errors.includes("ENOTFOUND")) return { ok: false, kind: "nxdomain", cname: l.cname };
  if (l.errors.includes("ESERVFAIL")) return { ok: false, kind: "servfail", cname: l.cname };
  if (l.errors.length && l.errors.every((c) => c === "ENODATA")) return { ok: false, kind: "nodata", cname: l.cname };
  return { ok: false, kind: "timeout", cname: l.cname };
}

/** DNS over HTTPS only (Cloudflare). Exported for tests and tooling. */
export async function dohResolve(host: string): Promise<ResolveResult> {
  const l = await dohLookup(host);
  return l ? toResult(l) : { ok: false, kind: "timeout", cname: null };
}

const DEFINITIVE = new Set(["ENOTFOUND", "ENODATA", "ESERVFAIL"]);

async function defaultResolve(host: string): Promise<ResolveResult> {
  const first = await systemLookup(host);
  const res = toResult(first);
  // Only ask a public resolver when the system one gave no real answer (timeout, refused).
  if (res.ok || first.errors.some((c) => DEFINITIVE.has(c))) return res;
  const second = await dohLookup(host);
  return second ? toResult(second) : res;
}

/* ---------- TLS ---------- */

/** Pure: turn a socket error into a TLS probe outcome. `connected` = the TCP connection opened. */
export function classifyTlsError(err: unknown, connected: boolean): TlsProbe {
  const code = codeOf(err);
  const msg = String((err as Error)?.message ?? "");
  if (!connected && (code === "ECONNREFUSED" || code === "ECONNRESET")) return code === "ECONNREFUSED" ? { kind: "refused" } : { kind: "handshake_closed" };
  if (!connected && (code === "ETIMEDOUT" || code === "ESOCKETTIMEDOUT")) return { kind: "timeout" };
  if (!connected && /^(EHOSTUNREACH|ENETUNREACH|EADDRNOTAVAIL|EAFNOSUPPORT|ENETDOWN|EHOSTDOWN)$/.test(code)) return { kind: "unreachable" };
  if (/wrong version number|http request|packet length too long|ERR_SSL_WRONG_VERSION/i.test(`${code} ${msg}`)) return { kind: "plain_http" };
  if (/protocol version|unsupported protocol|no protocols available|ERR_SSL_UNSUPPORTED_PROTOCOL|version too low|ERR_SSL_NO_PROTOCOLS/i.test(`${code} ${msg}`)) return { kind: "protocol" };
  if (
    code === "ECONNRESET" || code === "EPIPE" ||
    /disconnected before secure TLS|unexpected eof|socket hang up|unrecognized name|unrecognised name|UNRECOGNIZED_NAME/i.test(`${code} ${msg}`)
  ) {
    return { kind: "handshake_closed" };
  }
  const reason = msg.replace(/^.*SSL routines:[^:]*:/i, "").replace(/\s*\([^)]*\)\s*$/, "").trim().slice(0, 120);
  return { kind: "handshake", reason: reason || code || "handshake failed" };
}

/** One TLS handshake to `ip` (port 443; the port argument is for tests only). */
export function defaultTls(ip: string, host: string, timeoutMs: number, port = 443): Promise<TlsProbe> {
  return new Promise((resolve) => {
    let connected = false;
    let done = false;
    const socket = tls.connect({
      host: ip, port, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false, timeout: timeoutMs,
    });
    const finish = (r: TlsProbe) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(r);
    };
    const timer = setTimeout(() => finish(connected ? { kind: "handshake_timeout" } : { kind: "timeout" }), timeoutMs + 500);
    socket.once("connect", () => { connected = true; });
    socket.once("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      const authError = socket.authorizationError ? String(socket.authorizationError) : null;
      const protocol = socket.getProtocol();
      if (!cert?.valid_to) return finish({ kind: "handshake_closed" });
      const names = (cert.subjectaltname ?? "").split(", ").filter((x) => x.startsWith("DNS:")).map((x) => x.slice(4)).slice(0, 50);
      const iss = cert.issuer as Record<string, string | string[]> | undefined;
      const o = iss?.O ?? iss?.CN;
      finish({
        kind: "ok",
        authError,
        validFrom: new Date(cert.valid_from).toISOString(),
        expiresAt: new Date(cert.valid_to).toISOString(),
        altNames: names,
        issuer: (Array.isArray(o) ? o[0] : o) ?? null,
        protocol,
      });
    });
    socket.once("timeout", () => finish(connected ? { kind: "handshake_timeout" } : { kind: "timeout" }));
    socket.once("error", (err) => finish(classifyTlsError(err, connected)));
  });
}

/* ---------- HTTP on port 80 ---------- */

async function defaultHttp(host: string, timeoutMs: number): Promise<HttpProbe> {
  try {
    const r = await probeOnce(`http://${host}/`, timeoutMs);
    return { status: r.status };
  } catch (err) {
    const code = codeOf(err);
    if (code === "ECONNREFUSED") return { error: "refused" };
    if (code === "ETIMEDOUT" || code === "ESOCKETTIMEDOUT") return { error: "timeout" };
    if (code === "ECONNRESET" || code === "EPIPE") return { error: "reset" };
    return { error: "other" };
  }
}

/** One HTTPS request that ignores certificate problems: did the server answer with an HTTP status? */
function httpsAnswer(host: string, timeoutMs: number): Promise<HttpProbe> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r: HttpProbe) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      req.destroy();
      resolve(r);
    };
    const req = https.request(
      { host, port: 443, path: "/", method: "GET", servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false, agent: false, lookup: guardedLookup as never, headers: { "User-Agent": UA, Connection: "close" } },
      (res) => finish({ status: res.statusCode ?? 0 }),
    );
    const timer = setTimeout(() => finish({ error: "timeout" }), timeoutMs);
    req.on("error", (err: NodeJS.ErrnoException) => finish({ error: err.code === "ECONNREFUSED" ? "refused" : err.code === "ECONNRESET" ? "reset" : "other" }));
    req.end();
  });
}

export const defaultProbes: Probes = { resolve: defaultResolve, tls: defaultTls, http: defaultHttp, https: httpsAnswer };

/* ---------- Diagnosis ---------- */

const isV4 = (ip: string) => net.isIP(ip) === 4;

/** Certificate verification code from Node → diagnosis code. */
export function certCode(authError: string): DiagCode {
  switch (authError) {
    case "CERT_HAS_EXPIRED": return "ssl_expired";
    case "CERT_NOT_YET_VALID": return "ssl_not_yet_valid";
    case "DEPTH_ZERO_SELF_SIGNED_CERT": return "ssl_self_signed";
    case "ERR_TLS_CERT_ALTNAME_INVALID": return "ssl_hostname_mismatch";
    case "UNABLE_TO_VERIFY_LEAF_SIGNATURE":
    case "UNABLE_TO_GET_ISSUER_CERT_LOCALLY": return "ssl_chain_incomplete";
    default: return "ssl_untrusted";
  }
}

const UNTRUSTED_REASON: Record<string, string> = {
  SELF_SIGNED_CERT_IN_CHAIN: "The certificate chain contains a self-signed certificate that browsers don't trust.",
  CERT_REVOKED: "The certificate was revoked by its authority.",
};

/** Diagnosis for a certificate that was presented but fails verification. Null when it is fine. */
export function diagnoseCertificate(
  host: string,
  authError: string | null,
  cert: { validFrom?: string | null; expiresAt?: string | null; altNames?: string[]; issuer?: string | null },
  extra: Partial<DiagFacts> = {},
): Diagnosis | null {
  if (!authError) return null;
  return diagnosisFor(certCode(authError), { ...extra, host, ...cert, reason: UNTRUSTED_REASON[authError] ?? null });
}

/** What the original request said went wrong (describeRequestError text), for the HTTP stage. */
function httpStage(host: string, facts: DiagFacts, firstError: string | null): Diagnosis {
  const f = { ...facts, tlsOk: true };
  const e = firstError ?? "";
  const certErr = /^TLS certificate error \(([A-Z0-9_]+)\)$/.exec(e);
  if (certErr) {
    return diagnoseCertificate(host, certErr[1], { validFrom: facts.validFrom, expiresAt: facts.expiresAt, altNames: facts.altNames, issuer: facts.issuer }, facts) ?? diagnosisFor("ssl_untrusted", f);
  }
  const status = /^HTTP (\d{3})$/.exec(e);
  if (status) return httpStatusDiagnosis(host, Number(status[1]), f);
  if (/redirect/i.test(e)) return diagnosisFor("redirect_loop", f);
  if (/connection reset|closed the connection/i.test(e)) return diagnosisFor("empty_reply", f);
  if (/timed out|didn't answer/i.test(e)) return diagnosisFor("http_timeout", f);
  return diagnosisFor("unknown", { ...f, reason: /headers too large/i.test(e) ? "The response headers were too large to read." : null });
}

const RANK: Record<TlsProbe["kind"], number> = {
  ok: 0, handshake_closed: 1, plain_http: 1, protocol: 1, handshake: 1, handshake_timeout: 1, refused: 2, timeout: 3, unreachable: 4,
};

/** One sentence of the UA string, shared with the monitor's requests. */
const UA = "WebsitesWithPunch-Monitor/1.0 (+https://www.websiteswithpunch.com)";

/**
 * Explain a failed load of `host`. `firstError` is what the plain request reported (e.g.
 * "Connection reset"), used when DNS, TCP and TLS all look fine and the failure is in HTTP.
 */
/**
 * Explain a failed load of `host`, plus what plain HTTP (port 80) and HTTPS (port 443, any
 * certificate accepted) answered, so the down checker can tell "up with an SSL problem" from down.
 */
export async function diagnoseHostWithAnswers(host: string, firstError: string | null = null, probes: Probes = defaultProbes): Promise<HostDiagnosis> {
  const [diagnosis, http, secure] = await Promise.all([
    diagnoseHostInner(host, firstError, probes),
    probes.http(host, CONNECT_TIMEOUT_MS).catch((): HttpProbe => ({ error: "other" })),
    probes.https ? probes.https(host, CONNECT_TIMEOUT_MS).catch((): HttpProbe => ({ error: "other" })) : Promise.resolve<HttpProbe>({ error: "other" }),
  ]);
  return {
    diagnosis,
    httpStatus: "status" in http ? http.status : null,
    httpsStatus: "status" in secure ? secure.status : null,
  };
}

export async function diagnoseHost(host: string, firstError: string | null = null, probes: Probes = defaultProbes): Promise<Diagnosis> {
  return diagnoseHostInner(host, firstError, probes);
}

async function diagnoseHostInner(host: string, firstError: string | null, probes: Probes): Promise<Diagnosis> {
  const dnsRes = await probes.resolve(host);
  if (!dnsRes.ok) {
    const code: DiagCode =
      dnsRes.kind === "blocked" ? "blocked"
      : dnsRes.kind === "servfail" ? "dns_servfail"
      : dnsRes.kind === "timeout" ? "dns_timeout"
      : dnsRes.cname || dnsRes.kind === "nodata" ? "dns_no_address"
      : "dns_nxdomain";
    return diagnosisFor(code, { host, cname: dnsRes.cname });
  }

  const ips = [...dnsRes.ips.filter(isV4), ...dnsRes.ips.filter((i) => !isV4(i))];
  const facts: DiagFacts = { host, ips, cname: dnsRes.cname };
  const targets = ips.slice(0, MAX_ADDRS);
  const [probed, http] = await Promise.all([
    Promise.all(targets.map((ip) => probes.tls(ip, host, CONNECT_TIMEOUT_MS))),
    probes.http(host, CONNECT_TIMEOUT_MS),
  ]);
  const httpOk = "status" in http;
  if (httpOk) facts.httpStatus = http.status;

  // The first address that completed a handshake wins; otherwise the most informative failure.
  const best = [...probed].sort((a, b) => RANK[a.kind] - RANK[b.kind])[0];
  switch (best.kind) {
    case "ok": {
      const cert = { validFrom: best.validFrom, expiresAt: best.expiresAt, altNames: best.altNames, issuer: best.issuer };
      return (
        diagnoseCertificate(host, best.authError, cert, facts) ??
        httpStage(host, { ...facts, ...cert }, firstError)
      );
    }
    case "refused":
      return httpOk ? diagnosisFor("no_ssl", { ...facts, noSsl: "closed" }) : diagnosisFor("tcp_refused", facts);
    case "timeout":
      return httpOk ? diagnosisFor("https_blocked", facts) : diagnosisFor("tcp_timeout", facts);
    case "unreachable":
      return probed.every((_, i) => !isV4(targets[i])) ? diagnosisFor("ipv6_only", facts) : diagnosisFor("host_unreachable", facts);
    case "handshake_closed":
      return httpOk ? diagnosisFor("no_ssl", { ...facts, noSsl: "handshake" }) : diagnosisFor("empty_reply", facts);
    case "plain_http":
      return diagnosisFor("no_ssl", { ...facts, noSsl: "plain" });
    case "protocol":
      return diagnosisFor("ssl_protocol", facts);
    case "handshake_timeout":
      return diagnosisFor("ssl_handshake", { ...facts, reason: "no reply during the handshake" });
    default:
      return diagnosisFor("ssl_handshake", { ...facts, reason: best.reason });
  }
}
