import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyTlsError, diagnoseHost, type HttpProbe, type Probes, type ResolveResult, type TlsProbe } from "../src/lib/tools/diagnose";
import { splitPlain, withPlain, httpGloss, headlineGloss } from "../src/lib/tools/plain";
const main = (x: string | undefined) => splitPlain(x ?? "").main;
import { diagnosisFor, diagnosisLine, certDate, asDiagnosis, downToolVerdict, uptimeSteps, asVerdict, type DiagCode } from "../src/lib/tools/diagnosis";

const OK_DNS: ResolveResult = { ok: true, ips: ["35.165.9.77", "34.218.25.235"], cname: "v2.spgo.io." };
const GOOD_CERT: Extract<TlsProbe, { kind: "ok" }> = { kind: "ok", authError: null, validFrom: "2026-01-01T00:00:00.000Z", expiresAt: "2027-01-01T00:00:00.000Z", altNames: ["site.test"], issuer: "Let's Encrypt", protocol: "TLSv1.3" };

function probes(p: { dns?: ResolveResult; tls?: TlsProbe | TlsProbe[]; http?: HttpProbe }): Probes {
  return {
    resolve: async () => p.dns ?? OK_DNS,
    tls: async () => (Array.isArray(p.tls) ? p.tls[0] : p.tls) ?? GOOD_CERT,
    http: async () => p.http ?? { status: 200 },
  };
}
const run = (p: Parameters<typeof probes>[0], firstError: string | null = null) => diagnoseHost("site.test", firstError, probes(p));

test("DNS: NXDOMAIN, no address, SERVFAIL, timeout, blocked", async () => {
  assert.equal(main((await run({ dns: { ok: false, kind: "nxdomain", cname: null } })).headline), "Domain doesn't exist");
  assert.equal((await run({ dns: { ok: false, kind: "nodata", cname: null } })).code, "dns_no_address");
  assert.equal((await run({ dns: { ok: false, kind: "nxdomain", cname: "gone.example." } })).code, "dns_no_address");
  assert.equal((await run({ dns: { ok: false, kind: "servfail", cname: null } })).code, "dns_servfail");
  assert.equal((await run({ dns: { ok: false, kind: "timeout", cname: null } })).code, "dns_timeout");
  assert.equal((await run({ dns: { ok: false, kind: "blocked", cname: null } })).code, "blocked");
});

test("track.babaroni.fr case: handshake closed with no certificate, plain HTTP works", async () => {
  const d = await run({ tls: { kind: "handshake_closed" }, http: { status: 404 } }, "Connection reset");
  assert.equal(d.code, "no_ssl");
  assert.equal(main(d.headline), "No SSL certificate");
  assert.match(d.detail, /closed it during the SSL handshake/);
  assert.match(d.detail, /HTTP 404/);
  assert.match(d.fix, /v2\.spgo\.io/);
  assert.deepEqual(d.steps.map((s) => s.ok), [true, true, false, true]);
});

test("TCP: refused, timeout, unreachable, IPv6 only", async () => {
  assert.equal(main((await run({ tls: { kind: "refused" }, http: { error: "refused" } })).headline), "Server refused the connection");
  assert.equal(main((await run({ tls: { kind: "timeout" }, http: { error: "timeout" } })).headline), "Server didn't respond");
  assert.equal((await run({ tls: { kind: "unreachable" }, http: { error: "other" } })).code, "host_unreachable");
  assert.equal((await run({ dns: { ok: true, ips: ["2606:4700::1"], cname: null }, tls: { kind: "unreachable" }, http: { error: "other" } })).code, "ipv6_only");
});

test("port 443 closed or blocked while plain HTTP works means no working SSL", async () => {
  const closed = await run({ tls: { kind: "refused" }, http: { status: 200 } });
  assert.equal(closed.code, "no_ssl");
  assert.match(closed.detail, /Port 443 \(HTTPS\) is closed/);
  assert.equal((await run({ tls: { kind: "timeout" }, http: { status: 200 } })).code, "https_blocked");
  const plain = await run({ tls: { kind: "plain_http" }, http: { status: 200 } });
  assert.equal(plain.code, "no_ssl");
  assert.match(plain.detail, /plain HTTP instead of HTTPS/);
});

test("TLS: expired, not yet valid, self-signed, wrong name, incomplete chain, untrusted", async () => {
  const bad = (authError: string) => run({ tls: { ...GOOD_CERT, authError, expiresAt: "2026-03-03T10:00:00.000Z" } });
  const expired = await bad("CERT_HAS_EXPIRED");
  assert.equal(main(expired.headline), "SSL certificate expired on 3 Mar 2026");
  assert.equal((await bad("CERT_NOT_YET_VALID")).code, "ssl_not_yet_valid");
  assert.equal(main((await bad("DEPTH_ZERO_SELF_SIGNED_CERT")).headline), "Self-signed SSL certificate");
  const mismatch = await bad("ERR_TLS_CERT_ALTNAME_INVALID");
  assert.equal(mismatch.code, "ssl_hostname_mismatch");
  assert.match(mismatch.detail, /site\.test/);
  assert.equal((await bad("UNABLE_TO_VERIFY_LEAF_SIGNATURE")).code, "ssl_chain_incomplete");
  assert.equal((await bad("SELF_SIGNED_CERT_IN_CHAIN")).code, "ssl_untrusted");
  assert.equal((await bad("CERT_REVOKED")).code, "ssl_untrusted");
});

test("TLS: protocol too old and other handshake failures", async () => {
  assert.equal(main((await run({ tls: { kind: "protocol" } })).headline), "Outdated SSL/TLS version");
  const hs = await run({ tls: { kind: "handshake", reason: "handshake failure" } });
  assert.equal(hs.code, "ssl_handshake");
  assert.match(hs.detail, /handshake failure/);
  // Closed during handshake and plain HTTP also fails: the server just hangs up.
  assert.equal((await run({ tls: { kind: "handshake_closed" }, http: { error: "reset" } })).code, "empty_reply");
});

test("HTTP stage uses the original request error once DNS, TCP and SSL are fine", async () => {
  assert.equal(main((await run({}, "HTTP 503")).headline), "Server error: HTTP 503");
  assert.equal((await run({}, "HTTP 403")).code, "http_4xx");
  assert.equal(main((await run({}, "Too many redirects")).headline), "Redirect loop");
  assert.equal((await run({}, "Connection reset")).code, "empty_reply");
  assert.equal((await run({}, "Timed out")).code, "http_timeout");
  assert.equal((await run({}, "Request failed")).code, "unknown");
  assert.equal((await run({}, "TLS certificate error (CERT_HAS_EXPIRED)")).code, "ssl_expired");
  assert.equal((await run({}, "TLS certificate error (ERR_TLS_CERT_ALTNAME_INVALID)")).code, "ssl_hostname_mismatch");
});

test("the best failure wins across several addresses", async () => {
  const seq: TlsProbe[] = [{ kind: "timeout" }, { kind: "handshake_closed" }];
  let i = 0;
  const p: Probes = { resolve: async () => OK_DNS, tls: async () => seq[i++ % 2], http: async () => ({ status: 404 }) };
  assert.equal((await diagnoseHost("site.test", null, p)).code, "no_ssl");
});

test("classifyTlsError maps socket errors", () => {
  const e = (code: string, message = "") => Object.assign(new Error(message), { code });
  assert.equal(classifyTlsError(e("ECONNREFUSED"), false).kind, "refused");
  assert.equal(classifyTlsError(e("ETIMEDOUT"), false).kind, "timeout");
  assert.equal(classifyTlsError(e("ENETUNREACH"), false).kind, "unreachable");
  assert.equal(classifyTlsError(e("ECONNRESET", "Client network socket disconnected before secure TLS connection was established"), true).kind, "handshake_closed");
  assert.equal(classifyTlsError(e("ERR_SSL_WRONG_VERSION_NUMBER", "wrong version number"), true).kind, "plain_http");
  assert.equal(classifyTlsError(e("ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION", "tlsv1 alert protocol version"), true).kind, "protocol");
  assert.equal(classifyTlsError(e("ERR_SSL_TLSV1_UNRECOGNIZED_NAME", "tlsv1 unrecognized name"), true).kind, "handshake_closed");
  const hs = classifyTlsError(e("ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE", "error:0A000410:SSL routines::ssl/tls alert handshake failure"), true);
  assert.deepEqual(hs, { kind: "handshake", reason: "ssl/tls alert handshake failure" });
});

test("every diagnosis states the reason plainly, with no blame or reassurance about our checker, and has a fix", () => {
  const codes: DiagCode[] = [
    "blocked", "dns_nxdomain", "dns_no_address", "dns_servfail", "dns_timeout", "ipv6_only", "tcp_refused", "tcp_timeout",
    "host_unreachable", "no_ssl", "https_blocked", "ssl_expired", "ssl_not_yet_valid", "ssl_self_signed", "ssl_hostname_mismatch",
    "ssl_chain_incomplete", "ssl_untrusted", "ssl_protocol", "ssl_handshake", "http_5xx", "http_4xx", "redirect_loop", "empty_reply",
    "http_timeout", "unknown",
  ];
  for (const code of codes) {
    const d = diagnosisFor(code, { host: "site.test", ips: ["1.2.3.4"], expiresAt: "2026-03-03T00:00:00Z", statusCode: code === "http_4xx" ? 404 : 503 });
    assert.ok(d.headline && d.summary && d.fix && d.steps.length === 4, code);
    assert.doesNotMatch(d.headline, /unreachable/i, code);
    assert.doesNotMatch(`${d.headline} ${d.summary} ${d.detail}`, /site's side|our checker|Our checker|not our/i, code);
    assert.match(d.fix, /\S/);
  }
  const noSsl = diagnosisFor("no_ssl", { host: "track.babaroni.fr", ips: ["54.212.90.179", "1.1.1.1", "8.8.8.8"] });
  assert.equal(noSsl.summary, "track.babaroni.fr resolves to 54.212.90.179 (+2 more), but it has no working SSL certificate, so HTTPS fails.");
});

test("down checker verdict: up when the server answers, with amber notes for SSL problems and 4xx", () => {
  const noSsl = diagnosisFor("no_ssl", { host: "track.babaroni.fr", ips: ["54.212.90.179"], httpStatus: 404 });
  // track.babaroni.fr: HTTPS handshake closed with no certificate, plain HTTP answers 404.
  const v = downToolVerdict({ host: "track.babaroni.fr", httpsStatus: null, result: "error", diagnosis: noSsl, httpStatus: 404 });
  assert.equal(v.state, "up");
  assert.deepEqual(v.notes.map((n) => n.text), ["HTTPS isn't working: no SSL certificate (visitors will see a \"Not secure\" warning)", "The page returned HTTP 404 (the server is running, but there's no page at this address)"]);
  assert.equal(v.answeredVia, "http");
  assert.ok(v.notes[0].fix);
  const steps = uptimeSteps(noSsl, "up");
  assert.equal(steps.find((x) => x.label === "SSL certificate")?.ok, "warn");

  // Same SSL failure but nothing answers on port 80 either: down.
  const none = downToolVerdict({ host: "x.test", httpsStatus: null, result: "error", diagnosis: noSsl, httpStatus: null });
  assert.equal(none.state, "down");

  // Expired certificate, but HTTPS still answers with 200 when the certificate is ignored: up + note.
  const expired = diagnosisFor("ssl_expired", { host: "x.test", expiresAt: "2026-03-03T00:00:00Z" });
  const e = downToolVerdict({ host: "x.test", httpsStatus: null, result: "error", diagnosis: expired, httpStatus: null, httpsAnswer: 200 });
  assert.equal(e.state, "up");
  assert.equal(e.notes[0].text, "HTTPS isn't trusted: SSL certificate expired on 3 Mar 2026 (browsers will warn that the site isn't secure)");
  assert.equal(e.answeredVia, "https");

  // HTTPS answered 404: up with a page note. 503: down.
  assert.equal(downToolVerdict({ host: "x.test", httpsStatus: 404, result: "down", diagnosis: diagnosisFor("http_4xx", { host: "x.test", statusCode: 404 }) }).state, "up");
  const d503 = downToolVerdict({ host: "x.test", httpsStatus: 503, result: "down", diagnosis: diagnosisFor("http_5xx", { host: "x.test", statusCode: 503 }) });
  assert.equal(d503.state, "down");
  assert.equal(main(d503.reason?.headline), "Server error: HTTP 503");

  // Plain HTTP answers 503 only: down.
  assert.equal(downToolVerdict({ host: "x.test", httpsStatus: null, result: "error", diagnosis: noSsl, httpStatus: 503 }).state, "down");

  // Nothing answers: DNS failure, refused, timeout, closed.
  for (const code of ["dns_nxdomain", "tcp_refused", "tcp_timeout", "empty_reply", "redirect_loop"] as DiagCode[]) {
    assert.equal(downToolVerdict({ host: "x.test", httpsStatus: null, result: "error", diagnosis: diagnosisFor(code, { host: "x.test" }) }).state, "down", code);
  }
  // Healthy.
  assert.deepEqual(downToolVerdict({ host: "x.test", httpsStatus: 200, result: "up", diagnosis: null }).state, "up");
  assert.deepEqual(asVerdict(JSON.parse(JSON.stringify(v))), v);
  assert.equal(asVerdict({ state: "maybe" }), null);
});

test("helpers: date, one-line text, reading a diagnosis back", () => {
  assert.equal(certDate("2026-03-03T23:59:00Z"), "3 Mar 2026");
  assert.equal(certDate("nope"), null);
  const d = diagnosisFor("no_ssl", { host: "a.test" });
  assert.match(diagnosisLine(d), /^No SSL certificate \(visitors will see a "Not secure" warning\)\. /);
  assert.deepEqual(asDiagnosis(JSON.parse(JSON.stringify(d))), d);
  assert.equal(asDiagnosis({ headline: 1 }), null);
  assert.equal(asDiagnosis(null), null);
});

test("defaultTls against real local sockets: refused, hang-up, plain HTTP, silent server", async () => {
  const net = await import("node:net");
  const http = await import("node:http");
  const { defaultTls } = await import("../src/lib/tools/diagnose");
  const probeServer = async (srv: import("node:net").Server) => {
    const sockets = new Set<import("node:net").Socket>();
    srv.on("connection", (s) => sockets.add(s));
    await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
    const { port } = srv.address() as import("node:net").AddressInfo;
    try {
      return await defaultTls("127.0.0.1", "site.test", 800, port);
    } finally {
      for (const s of sockets) s.destroy();
      await new Promise((r) => srv.close(r));
    }
  };
  assert.deepEqual(await probeServer(net.createServer((s) => s.destroy())), { kind: "handshake_closed" });
  assert.deepEqual(await probeServer(http.createServer((_, res) => res.end("hi"))), { kind: "plain_http" });
  assert.deepEqual(await probeServer(net.createServer(() => undefined)), { kind: "handshake_timeout" });
  const spare = net.createServer();
  await new Promise<void>((r) => spare.listen(0, "127.0.0.1", r));
  const { port } = spare.address() as import("node:net").AddressInfo;
  await new Promise((r) => spare.close(r));
  assert.deepEqual(await defaultTls("127.0.0.1", "site.test", 800, port), { kind: "refused" });
});

test("plain language glosses sit in brackets after the technical line", () => {
  assert.equal(httpGloss(404), "the server is running, but there's no page at this address");
  assert.equal(httpGloss(403), "the server is blocking access to this page");
  assert.equal(httpGloss(401), "this page needs a login");
  assert.equal(httpGloss(429), "too many requests, the site is rate-limiting visitors");
  assert.equal(httpGloss(500), "the site's code crashed while loading this page");
  assert.equal(httpGloss(502), "the server behind the site isn't answering");
  assert.equal(httpGloss(504), "the server behind the site isn't answering");
  assert.equal(httpGloss(503), "the site is temporarily unavailable or overloaded");
  assert.equal(headlineGloss("no_ssl"), 'visitors will see a "Not secure" warning');
  assert.equal(headlineGloss("dns_nxdomain"), "this domain name isn't registered or set up");
  assert.equal(headlineGloss("tcp_refused"), "nothing on the server is accepting visitors");
  assert.equal(withPlain("The page returned HTTP 404", httpGloss(404)), "The page returned HTTP 404 (the server is running, but there's no page at this address)");
  assert.equal(withPlain("Ended.", "plain"), "Ended (plain).");
  assert.equal(withPlain("Already (plain)", "plain"), "Already (plain)");
  assert.deepEqual(splitPlain("No SSL certificate (visitors will see a \"Not secure\" warning)"), { main: "No SSL certificate", gloss: 'visitors will see a "Not secure" warning' });
  const d = diagnosisFor("dns_nxdomain", { host: "shop.exampel-store.com" });
  assert.match(d.headline, /\(this domain name isn't registered or set up\)/);
  assert.match(d.steps[0].text, /\(this domain name isn't registered or set up\)/);
  // Every diagnosis has a gloss on the headline (or a known HTTP one).
  const codes = ["blocked","dns_nxdomain","dns_no_address","dns_servfail","dns_timeout","ipv6_only","tcp_refused","tcp_timeout","host_unreachable","no_ssl","https_blocked","ssl_expired","ssl_not_yet_valid","ssl_self_signed","ssl_hostname_mismatch","ssl_chain_incomplete","ssl_untrusted","ssl_protocol","ssl_handshake","http_5xx","http_4xx","redirect_loop","empty_reply","http_timeout","unknown"] as const;
  for (const code of codes) {
    const x = diagnosisFor(code, { host: "site.test", ips: ["1.2.3.4"], expiresAt: "2026-03-03T00:00:00Z", statusCode: code === "http_4xx" ? 404 : 503 });
    assert.match(x.headline, / \(.+\)$/, code);
    assert.doesNotMatch(x.headline + x.detail, /site's side|our checker|Our checker/i, code);
  }
});
