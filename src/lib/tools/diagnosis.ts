/**
 * Plain-English diagnosis of a failed website check. Pure and client-safe (no Node imports), so
 * every headline, sentence and fix is unit tested. The wording always makes clear that our
 * checker reached the internet and the problem is on the checked site's side; the probes that
 * collect the facts live in diagnose.ts.
 */

export type DiagCode =
  | "blocked"
  | "dns_nxdomain"
  | "dns_no_address"
  | "dns_servfail"
  | "dns_timeout"
  | "ipv6_only"
  | "tcp_refused"
  | "tcp_timeout"
  | "host_unreachable"
  | "no_ssl"
  | "https_blocked"
  | "ssl_expired"
  | "ssl_not_yet_valid"
  | "ssl_self_signed"
  | "ssl_hostname_mismatch"
  | "ssl_chain_incomplete"
  | "ssl_untrusted"
  | "ssl_protocol"
  | "ssl_handshake"
  | "http_5xx"
  | "http_4xx"
  | "redirect_loop"
  | "empty_reply"
  | "http_timeout"
  | "unknown";

export type DiagStage = "dns" | "connect" | "tls" | "http";

/** One line of the "what we checked" list: ok true = passed, false = failed, null = not reached. */
export type DiagStep = { label: string; ok: boolean | null; text: string };

export type Diagnosis = {
  code: DiagCode;
  stage: DiagStage;
  /** Names the site's problem, e.g. "No SSL certificate". */
  headline: string;
  /** One sentence: what our checker did and that the problem is on the site's side. */
  summary: string;
  /** The technical detail of the failure. */
  detail: string;
  /** What the site owner should do. */
  fix: string;
  steps: DiagStep[];
};

/** Facts the probes collected. Everything is optional: copy only uses what is known. */
export type DiagFacts = {
  host: string;
  /** Addresses the host resolved to (shown, first only). */
  ips?: string[];
  cname?: string | null;
  /** HTTP status of plain http:// on port 80, when it answered. */
  httpStatus?: number | null;
  /** Certificate dates (ISO) and names, when a certificate was seen. */
  validFrom?: string | null;
  expiresAt?: string | null;
  altNames?: string[];
  issuer?: string | null;
  /** Status code for http_4xx / http_5xx. */
  statusCode?: number | null;
  /** Human reason from the failing step, e.g. the TLS alert. */
  reason?: string | null;
  /** How HTTPS is missing: port 443 closed, port 443 speaking plain HTTP, or a handshake closed with no certificate. */
  noSsl?: "closed" | "plain" | "handshake";
  /** True when the SSL certificate was fine and the failure came after it. */
  tlsOk?: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "3 Mar 2026" in UTC, so it matches the certificate and never shifts by time zone. */
export function certDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const STATUS_TEXT: Record<number, string> = {
  400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed",
  408: "Request Timeout", 410: "Gone", 429: "Too Many Requests", 451: "Unavailable For Legal Reasons",
  500: "Internal Server Error", 501: "Not Implemented", 502: "Bad Gateway", 503: "Service Unavailable",
  504: "Gateway Timeout", 520: "Unknown Error (Cloudflare)", 521: "Web Server Is Down (Cloudflare)",
  522: "Connection Timed Out (Cloudflare)", 523: "Origin Is Unreachable (Cloudflare)",
  524: "A Timeout Occurred (Cloudflare)", 525: "SSL Handshake Failed (Cloudflare)", 526: "Invalid SSL Certificate (Cloudflare)",
};

export const statusText = (code: number) => STATUS_TEXT[code] ?? (code >= 500 ? "Server Error" : "Error");

const OUR_SIDE = "The problem is on the site's side, not our checker.";

const ipText = (f: DiagFacts) => {
  const ips = f.ips ?? [];
  if (!ips.length) return null;
  return `${ips[0]}${ips.length > 1 ? ` (+${ips.length - 1} more)` : ""}`;
};

const dnsStep = (f: DiagFacts): DiagStep => {
  const ip = ipText(f);
  return {
    label: "DNS lookup",
    ok: true,
    text: ip ? `Found ${ip}${f.cname ? ` via ${f.cname.replace(/\.$/, "")}` : ""}` : "Found an address",
  };
};

const skipped = (label: string): DiagStep => ({ label, ok: null, text: "Not reached" });

type Build = Pick<Diagnosis, "headline" | "summary" | "detail" | "fix"> & { stage: DiagStage; steps: DiagStep[] };

/** Build the copy for one diagnosis code. */
export function diagnosisFor(code: DiagCode, f: DiagFacts): Diagnosis {
  const h = f.host;
  const ip = ipText(f);
  const resolved = ip ? `Our checker found ${h} at ${ip}` : `Our checker looked up ${h}`;
  const dns = dnsStep(f);
  const connectOk: DiagStep = { label: "Port 443", ok: true, text: "Connection opened" };
  const httpPlain = f.httpStatus != null ? `Plain HTTP on port 80 answers (HTTP ${f.httpStatus}).` : "";
  const fixHost = f.cname
    ? ` Your DNS points ${h} at ${f.cname.replace(/\.$/, "")}: add ${h} as a custom domain in that service's dashboard so it can issue the certificate.`
    : "";

  const b = ((): Build => {
    switch (code) {
      case "blocked":
        return {
          stage: "dns",
          headline: "Can't check this address",
          summary: `${h} points to a private or reserved address, which our public checker never connects to.`,
          detail: "Private, loopback and reserved addresses are blocked for safety.",
          fix: "Point the domain's A or AAAA record at the server's public IP address.",
          steps: [{ label: "DNS lookup", ok: false, text: "Points to a private address" }, skipped("Port 443"), skipped("SSL certificate"), skipped("HTTP")],
        };
      case "dns_nxdomain":
        return {
          stage: "dns",
          headline: "Domain doesn't exist",
          summary: `The DNS lookup for ${h} came back "no such domain" (NXDOMAIN). ${OUR_SIDE}`,
          detail: `${h} isn't registered, has expired, or its DNS records were removed.`,
          fix: "Check the spelling. If it's your domain, renew it if it expired (see our domain expiry checker) and make sure its DNS records exist at your DNS host.",
          steps: [{ label: "DNS lookup", ok: false, text: "No such domain (NXDOMAIN)" }, skipped("Port 443"), skipped("SSL certificate"), skipped("HTTP")],
        };
      case "dns_no_address":
        return {
          stage: "dns",
          headline: "No DNS address for this domain",
          summary: f.cname
            ? `${h} points to ${f.cname.replace(/\.$/, "")}, but that name has no IP address, so there is no server to connect to. ${OUR_SIDE}`
            : `${h} exists in DNS but has no A or AAAA record, so there is no server to connect to. ${OUR_SIDE}`,
          detail: f.cname ? `The CNAME target ${f.cname.replace(/\.$/, "")} returned no IPv4 or IPv6 address.` : "The domain returned no IPv4 or IPv6 address.",
          fix: f.cname
            ? `Fix the CNAME for ${h}: point it at a name that exists, or replace it with an A record for your server.`
            : `Add an A record (or a CNAME) for ${h} that points at your server or host.`,
          steps: [{ label: "DNS lookup", ok: false, text: "No A or AAAA record" }, skipped("Port 443"), skipped("SSL certificate"), skipped("HTTP")],
        };
      case "dns_servfail":
        return {
          stage: "dns",
          headline: "DNS servers are failing",
          summary: `The domain's DNS servers returned an error (SERVFAIL) instead of an address for ${h}. ${OUR_SIDE}`,
          detail: "Typical causes: nameservers that are down or misconfigured, a broken delegation, or invalid DNSSEC records.",
          fix: "Check the nameservers set at your registrar. If you recently enabled DNSSEC, make sure the DS record matches your DNS host, or turn DNSSEC off.",
          steps: [{ label: "DNS lookup", ok: false, text: "Server failure (SERVFAIL)" }, skipped("Port 443"), skipped("SSL certificate"), skipped("HTTP")],
        };
      case "dns_timeout":
        return {
          stage: "dns",
          headline: "DNS servers didn't answer",
          summary: `We asked for ${h}'s address and no answer came back in time, so we couldn't check the site itself.`,
          detail: "The domain's nameservers didn't respond. This can also be a short-lived DNS hiccup, so it is worth one retry.",
          fix: "Try again in a minute. If it keeps failing, check that the nameservers set at your registrar are online.",
          steps: [{ label: "DNS lookup", ok: false, text: "No answer in time" }, skipped("Port 443"), skipped("SSL certificate"), skipped("HTTP")],
        };
      case "ipv6_only":
        return {
          stage: "connect",
          headline: "Only an IPv6 address found",
          summary: `${h} has only an IPv6 address and our server can't connect over IPv6, so we couldn't check it. This is a limit of our checker, not necessarily a problem with the site.`,
          detail: "Visitors on IPv4-only networks may not be able to reach a site that has no IPv4 address.",
          fix: `Add an A record (IPv4) for ${h} as well, so every visitor can reach it.`,
          steps: [dns, { label: "Port 443", ok: null, text: "IPv6 not available from our server" }, skipped("SSL certificate"), skipped("HTTP")],
        };
      case "tcp_refused":
        return {
          stage: "connect",
          headline: "Server refused the connection",
          summary: `${resolved}, but the server refused every connection on ports 443 and 80. ${OUR_SIDE}`,
          detail: "Nothing is listening for web traffic at that address: the web server is stopped, or a firewall is rejecting connections.",
          fix: "Start or restart your web server and make sure it listens on ports 80 and 443. Check your firewall and that the domain points at the right server IP.",
          steps: [dns, { label: "Port 443", ok: false, text: "Connection refused" }, skipped("SSL certificate"), { label: "HTTP", ok: false, text: "Connection refused on port 80" }],
        };
      case "tcp_timeout":
        return {
          stage: "connect",
          headline: "Server didn't respond",
          summary: `${resolved}, but the server never answered our connection attempt. ${OUR_SIDE}`,
          detail: "The connection timed out. The server is offline, overloaded, or a firewall is silently dropping traffic.",
          fix: "Check that the server is running and reachable from the internet. Make sure your firewall or security group allows ports 80 and 443, and that the domain points at the right IP.",
          steps: [dns, { label: "Port 443", ok: false, text: "Timed out" }, skipped("SSL certificate"), { label: "HTTP", ok: false, text: "Timed out on port 80" }],
        };
      case "host_unreachable":
        return {
          stage: "connect",
          headline: "Server isn't reachable",
          summary: `${resolved}, but there is no route to it from the internet. ${OUR_SIDE}`,
          detail: "The address is not reachable: the server is offline, the IP is no longer in use, or its network is down.",
          fix: "Check that the server or hosting plan is still active and that the domain's A record has the right IP address.",
          steps: [dns, { label: "Port 443", ok: false, text: "No route to host" }, skipped("SSL certificate"), skipped("HTTP")],
        };
      case "no_ssl": {
        const closed = f.noSsl === "closed";
        const plain = f.noSsl === "plain";
        return {
          stage: "tls",
          headline: "No SSL certificate",
          summary: `${resolved}, but it has no working SSL certificate, so HTTPS fails. ${OUR_SIDE}`,
          detail: closed
            ? `Port 443 (HTTPS) is closed. ${httpPlain}`.trim()
            : plain
              ? `Port 443 answers with plain HTTP instead of HTTPS. ${httpPlain}`.trim()
              : `The server accepted the connection on port 443 but closed it during the SSL handshake without presenting a certificate. ${httpPlain}`.trim(),
          fix: `Install an SSL certificate for ${h} (most hosts and CDNs issue a free one) and turn HTTPS on.${fixHost}`,
          steps: [
            dns,
            closed ? { label: "Port 443", ok: false, text: "Closed (connection refused)" } : connectOk,
            { label: "SSL certificate", ok: false, text: closed ? "None (HTTPS is off)" : "None presented" },
            f.httpStatus != null ? { label: "HTTP", ok: true, text: `Plain HTTP answers (HTTP ${f.httpStatus})` } : skipped("HTTP"),
          ],
        };
      }
      case "https_blocked":
        return {
          stage: "connect",
          headline: "HTTPS port is blocked",
          summary: `${resolved}. Plain HTTP works, but the secure port 443 never answered. ${OUR_SIDE}`,
          detail: `Connections to port 443 timed out. ${httpPlain}`.trim(),
          fix: "Open port 443 in your firewall or security group and make sure your web server listens on it with an SSL certificate installed.",
          steps: [dns, { label: "Port 443", ok: false, text: "Timed out" }, skipped("SSL certificate"), f.httpStatus != null ? { label: "HTTP", ok: true, text: `Plain HTTP answers (HTTP ${f.httpStatus})` } : skipped("HTTP")],
        };
      case "ssl_expired": {
        const on = certDate(f.expiresAt);
        return {
          stage: "tls",
          headline: on ? `SSL certificate expired on ${on}` : "SSL certificate expired",
          summary: `${resolved} and connected, but its SSL certificate has expired, so browsers block the site. ${OUR_SIDE}`,
          detail: `The certificate${f.issuer ? ` from ${f.issuer}` : ""} ${on ? `ran out on ${on}` : "is past its end date"}.`,
          fix: "Renew the certificate (or fix automatic renewal, e.g. certbot or your host's auto-SSL) and reload your web server.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: on ? `Expired on ${on}` : "Expired" }, skipped("HTTP")],
        };
      }
      case "ssl_not_yet_valid": {
        const from = certDate(f.validFrom);
        return {
          stage: "tls",
          headline: from ? `SSL certificate isn't valid until ${from}` : "SSL certificate isn't valid yet",
          summary: `${resolved} and connected, but its SSL certificate isn't valid yet, so browsers block the site. ${OUR_SIDE}`,
          detail: "The certificate's start date is in the future, which usually means the server's clock is wrong.",
          fix: "Check the date and time on the server (enable time sync), or reissue the certificate.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: from ? `Valid from ${from}` : "Not valid yet" }, skipped("HTTP")],
        };
      }
      case "ssl_self_signed":
        return {
          stage: "tls",
          headline: "Self-signed SSL certificate",
          summary: `${resolved} and connected, but its SSL certificate is self-signed, so browsers show a security warning. ${OUR_SIDE}`,
          detail: "The certificate was signed by the server itself instead of a trusted certificate authority.",
          fix: "Replace it with a certificate from a trusted authority such as Let's Encrypt (free).",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "Self-signed, not trusted" }, skipped("HTTP")],
        };
      case "ssl_hostname_mismatch": {
        const names = (f.altNames ?? []).slice(0, 3);
        return {
          stage: "tls",
          headline: "SSL certificate is for a different domain",
          summary: `${resolved} and connected, but the SSL certificate it shows doesn't cover ${h}, so browsers block the site. ${OUR_SIDE}`,
          detail: names.length ? `The certificate covers ${names.join(", ")}${(f.altNames?.length ?? 0) > 3 ? " and more" : ""}, not ${h}.` : `The certificate doesn't list ${h}.`,
          fix: `Issue a certificate that includes ${h} (or a matching wildcard) and install it on the server.${fixHost}`,
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "Doesn't cover this domain" }, skipped("HTTP")],
        };
      }
      case "ssl_chain_incomplete":
        return {
          stage: "tls",
          headline: "SSL certificate chain is incomplete",
          summary: `${resolved} and connected, but the server doesn't send its intermediate certificate, so some browsers and apps block the site. ${OUR_SIDE}`,
          detail: "The server sent only the site's own certificate, not the intermediate certificate that links it to a trusted authority.",
          fix: "Install the full chain (fullchain.pem, or the CA bundle your certificate authority provides) on the server.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "Intermediate certificate missing" }, skipped("HTTP")],
        };
      case "ssl_untrusted":
        return {
          stage: "tls",
          headline: "SSL certificate isn't trusted",
          summary: `${resolved} and connected, but browsers won't trust its SSL certificate. ${OUR_SIDE}`,
          detail: f.reason || "The certificate chain doesn't lead to a trusted certificate authority.",
          fix: "Replace it with a certificate from a trusted authority such as Let's Encrypt (free) and install the full chain.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "Not trusted" }, skipped("HTTP")],
        };
      case "ssl_protocol":
        return {
          stage: "tls",
          headline: "Outdated SSL/TLS version",
          summary: `${resolved} and connected, but the server only offers an old, insecure SSL/TLS version that modern browsers refuse. ${OUR_SIDE}`,
          detail: "The server doesn't support TLS 1.2 or newer.",
          fix: "Update your web server's TLS settings (or its software) to allow TLS 1.2 and 1.3.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "TLS 1.2+ not supported" }, skipped("HTTP")],
        };
      case "ssl_handshake":
        return {
          stage: "tls",
          headline: "SSL handshake failed",
          summary: `${resolved} and connected, but the secure (SSL/TLS) handshake with ${h} failed. ${OUR_SIDE}`,
          detail: f.reason ? `The server reported: ${f.reason}.` : "The server rejected the secure connection.",
          fix: "Check the SSL certificate and TLS settings on your server or CDN, and that the domain is configured for HTTPS there.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: false, text: "Handshake failed" }, skipped("HTTP")],
        };
      case "http_5xx": {
        const c = f.statusCode ?? 500;
        return {
          stage: "http",
          headline: `Server error (HTTP ${c})`,
          summary: `${h} answered, but with an error (${c} ${statusText(c)}), so visitors see an error page. ${OUR_SIDE}`,
          detail: `The server returned HTTP ${c} ${statusText(c)}.`,
          fix: c === 502 || c === 504 || c >= 520
            ? "Your proxy or CDN can't get an answer from the origin server. Check that the origin is running, then purge the CDN cache."
            : c === 503
              ? "The server is overloaded or in maintenance mode. Check resource usage and any maintenance setting."
              : "Check your application error logs and roll back the latest deploy or plugin update.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: true, text: "Valid" }, { label: "HTTP", ok: false, text: `HTTP ${c} ${statusText(c)}` }],
        };
      }
      case "http_4xx": {
        const c = f.statusCode ?? 404;
        const guarded = c === 401 || c === 403 || c === 429;
        return {
          stage: "http",
          headline: `Page returned an error (HTTP ${c})`,
          summary: `${h} answered, but with ${c} ${statusText(c)}. ${OUR_SIDE}`,
          detail: guarded ? `HTTP ${c} often means a firewall, bot protection or login wall is turning away automated checks, so real visitors may be fine.` : `The server returned HTTP ${c} ${statusText(c)} for the home page.`,
          fix: guarded ? "If visitors can load the site, allow our checker in your firewall or bot protection. Otherwise remove the login or block." : "Check the home page route, recent deploys and that the domain points at the right site.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: true, text: "Valid" }, { label: "HTTP", ok: false, text: `HTTP ${c} ${statusText(c)}` }],
        };
      }
      case "redirect_loop":
        return {
          stage: "http",
          headline: "Redirect loop",
          summary: `${h} keeps redirecting in circles and never reaches a page. ${OUR_SIDE}`,
          detail: "We followed 5 redirects and the site was still redirecting. Browsers show ERR_TOO_MANY_REDIRECTS.",
          fix: "Check your HTTP-to-HTTPS and www redirects. A common cause is a CDN (like Cloudflare) set to Flexible SSL while the server also redirects to HTTPS.",
          steps: [dns, connectOk, { label: "SSL certificate", ok: true, text: "Valid" }, { label: "HTTP", ok: false, text: "Too many redirects" }],
        };
      case "empty_reply":
        return {
          stage: "http",
          headline: "Server closed the connection without replying",
          summary: `${resolved} and connected, but the server hung up before sending any response. ${OUR_SIDE}`,
          detail: "The web server or app crashed, restarted, or a proxy in front of it dropped the request.",
          fix: "Check your web server and application logs for crashes or restarts, and that the proxy or CDN can reach the origin.",
          steps: [dns, connectOk, f.tlsOk ? { label: "SSL certificate", ok: true, text: "Valid" } : skipped("SSL certificate"), { label: "HTTP", ok: false, text: "Connection closed, no response" }],
        };
      case "http_timeout":
        return {
          stage: "http",
          headline: "Site took too long to respond",
          summary: `${resolved} and connected, but ${h} didn't send a response in time. ${OUR_SIDE}`,
          detail: "The server accepted the connection but didn't answer within 10 seconds, so it is overloaded or stuck.",
          fix: "Check server load, slow database queries and any process that's hanging. Restart the application if needed.",
          steps: [dns, connectOk, f.tlsOk ? { label: "SSL certificate", ok: true, text: "Valid" } : skipped("SSL certificate"), { label: "HTTP", ok: false, text: "No response in 10 seconds" }],
        };
      default:
        return {
          stage: "http",
          headline: "Site didn't load",
          summary: `${resolved}, but the request to ${h} failed. ${OUR_SIDE}`,
          detail: f.reason || "The request failed for a reason the server didn't explain.",
          fix: "Check your web server, firewall and SSL settings, then run the check again.",
          steps: [dns, connectOk, skipped("SSL certificate"), { label: "HTTP", ok: false, text: "Request failed" }],
        };
    }
  })();

  return { code, ...b };
}

/** Diagnosis for an HTTP answer that counts as "down" (4xx / 5xx). */
export function httpStatusDiagnosis(host: string, statusCode: number, extra: Partial<DiagFacts> = {}): Diagnosis {
  return diagnosisFor(statusCode >= 500 ? "http_5xx" : "http_4xx", { ...extra, host, statusCode });
}

/** One line for places that show a single sentence (the homepage card, bulk rows, alerts). */
export function diagnosisLine(d: Pick<Diagnosis, "headline" | "summary">): string {
  return `${d.headline}. ${d.summary}`;
}

/** Read a diagnosis back from an API reply (untyped JSON). Null when it isn't one. */
export function asDiagnosis(v: unknown): Diagnosis | null {
  const d = v as Partial<Diagnosis> | null | undefined;
  if (!d || typeof d !== "object") return null;
  if (typeof d.headline !== "string" || typeof d.summary !== "string" || typeof d.fix !== "string") return null;
  const steps = Array.isArray(d.steps)
    ? d.steps.filter((x): x is DiagStep => !!x && typeof x.label === "string" && typeof x.text === "string")
    : [];
  return {
    code: (d.code ?? "unknown") as DiagCode,
    stage: (d.stage ?? "http") as DiagStage,
    headline: d.headline,
    summary: d.summary,
    detail: typeof d.detail === "string" ? d.detail : "",
    fix: d.fix,
    steps,
  };
}
