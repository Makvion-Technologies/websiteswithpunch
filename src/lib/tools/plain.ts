/**
 * Short plain-English glosses in round brackets after technical lines. One map so the down
 * checker, SSL checker, /is-down pages and homepage check all read the same way.
 */

import type { DiagCode } from "./diagnosis";

/** Append " (plain)" when a gloss is known and the line doesn't already carry it. */
export function withPlain(line: string, gloss: string | null | undefined): string {
  if (!gloss) return line;
  const t = line.trimEnd();
  if (t.endsWith(`(${gloss})`)) return t;
  // Keep a closing full stop after the bracket: "…certificate (gloss)."
  if (t.endsWith(".")) return `${t.slice(0, -1)} (${gloss}).`;
  return `${t} (${gloss})`;
}

/** Split "Technical line (plain gloss)" into its two parts, for styling. */
export function splitPlain(line: string): { main: string; gloss: string | null } {
  // Only split when the last bracket group is a known gloss, so "(+2 more)" style text stays as is.
  const m = /^(.*\S)\s\((.+)\)(\.?)$/.exec(line);
  if (!m || !KNOWN_GLOSSES.has(m[2])) return { main: line, gloss: null };
  return m ? { main: m[1] + m[3], gloss: m[2] } : { main: line, gloss: null };
}

/* ---------- HTTP status codes ---------- */

const HTTP_GLOSS: Record<number, string> = {
  400: "the request wasn't understood",
  401: "this page needs a login",
  403: "the server is blocking access to this page",
  404: "the server is running, but there's no page at this address",
  405: "this page doesn't allow that kind of request",
  408: "the server took too long to answer",
  410: "this page has been permanently removed",
  429: "too many requests, the site is rate-limiting visitors",
  451: "this page is blocked for legal reasons",
  500: "the site's code crashed while loading this page",
  501: "the server doesn't support what was asked",
  502: "the server behind the site isn't answering",
  503: "the site is temporarily unavailable or overloaded",
  504: "the server behind the site isn't answering",
  520: "the site behind Cloudflare returned something unexpected",
  521: "the site behind Cloudflare is down",
  522: "the site behind Cloudflare didn't answer in time",
  523: "Cloudflare can't reach the site",
  524: "the site behind Cloudflare took too long",
  525: "Cloudflare couldn't set up a secure connection to the site",
  526: "the site behind Cloudflare has an invalid SSL certificate",
};

/** Plain gloss for an HTTP status, or a short generic one for other 4xx / 5xx codes. */
export function httpGloss(code: number): string {
  if (HTTP_GLOSS[code]) return HTTP_GLOSS[code];
  if (code >= 500) return "the site's server hit an error";
  if (code >= 400) return "the page answered with an error";
  return "the server answered with this status";
}

/* ---------- Headlines (by diagnosis code) ---------- */

const HEADLINE_GLOSS: Partial<Record<DiagCode, string>> = {
  blocked: "this address can't be checked from the public internet",
  dns_nxdomain: "this domain name isn't registered or set up",
  dns_no_address: "the domain has no server address to connect to",
  dns_servfail: "the domain's name servers are broken",
  dns_timeout: "the domain's name servers didn't answer in time",
  ipv6_only: "this check only uses IPv4, so it couldn't reach the site",
  tcp_refused: "nothing on the server is accepting visitors",
  tcp_timeout: "the server never answered",
  host_unreachable: "there's no route to that server",
  no_ssl: "visitors will see a \"Not secure\" warning",
  https_blocked: "the secure HTTPS port is closed or blocked",
  ssl_expired: "browsers will warn that the site isn't secure",
  ssl_not_yet_valid: "browsers will warn that the site isn't secure",
  ssl_self_signed: "browsers will warn that the site isn't secure",
  ssl_hostname_mismatch: "browsers will warn that the site isn't secure",
  ssl_chain_incomplete: "some browsers will warn that the site isn't secure",
  ssl_untrusted: "browsers will warn that the site isn't secure",
  ssl_protocol: "modern browsers refuse to connect",
  ssl_handshake: "the secure connection couldn't be set up",
  redirect_loop: "the site keeps sending visitors in circles",
  empty_reply: "the server hung up without sending a page",
  http_timeout: "the site took too long to load",
  unknown: "the request failed for an unclear reason",
};

/** Gloss for a diagnosis headline. HTTP 4xx / 5xx use the status code when known. */
export function headlineGloss(code: DiagCode, statusCode?: number | null): string | null {
  if (code === "http_4xx" || code === "http_5xx") {
    return statusCode != null ? httpGloss(statusCode) : code === "http_5xx" ? "the site's server hit an error" : "the page answered with an error";
  }
  return HEADLINE_GLOSS[code] ?? null;
}

/* ---------- Detail lines ---------- */

const DETAIL_GLOSS: Partial<Record<DiagCode, string>> = {
  // no_ssl and https_blocked gloss each sentence of their detail inline (see diagnosis.ts).
  ssl_expired: "browsers will block or warn about the site until it is renewed",
  ssl_not_yet_valid: "browsers treat the certificate as invalid",
  ssl_self_signed: "browsers don't trust certificates the site signed itself",
  ssl_hostname_mismatch: "the certificate is for a different website name",
  ssl_chain_incomplete: "browsers can't link the certificate back to a trusted authority",
  ssl_untrusted: "browsers don't trust this certificate",
  ssl_protocol: "browsers only use newer, secure versions of HTTPS",
  ssl_handshake: "the secure connection couldn't finish",
  redirect_loop: "browsers stop with an \"ERR_TOO_MANY_REDIRECTS\" error",
  empty_reply: "visitors see a blank error instead of a page",
  http_timeout: "visitors see a slow or failed page load",
  tcp_refused: "visitors can't open the site at all",
  tcp_timeout: "visitors see a long wait and then a failure",
  host_unreachable: "visitors can't open the site at all",
  dns_nxdomain: "visitors can't find this website",
  dns_no_address: "visitors can't find a server for this website",
  dns_servfail: "visitors can't look up this website",
  dns_timeout: "looking up this website is slow or stuck",
  blocked: "only public sites can be checked",
  ipv6_only: "add an IPv4 address so every visitor can reach it",
};

/** Gloss for a diagnosis detail line. */
export function detailGloss(code: DiagCode, statusCode?: number | null): string | null {
  // The HTTP status headline already carries the gloss.
  if (code === "http_4xx" || code === "http_5xx") return null;
  return DETAIL_GLOSS[code] ?? null;
}

/* ---------- Step texts ---------- */

/** Gloss for one "what we checked" step line. */
export function stepGloss(label: string, text: string): string | null {
  if (label === "DNS lookup") {
    if (/No such domain \(NXDOMAIN\)/i.test(text)) return "this domain name isn't registered or set up";
    if (/No A or AAAA/i.test(text)) return "no server address to connect to";
    if (/SERVFAIL|Server failure/i.test(text)) return "the domain's name servers are broken";
    if (/No answer in time/i.test(text)) return "the name servers didn't reply";
    if (/private address/i.test(text)) return "this address isn't on the public internet";
    if (/^Found /i.test(text)) return "the domain points at a server";
    return null;
  }
  if (label === "Port 443") {
    if (/Connection opened/i.test(text)) return "the secure port is reachable";
    if (/Connection refused|^Closed/i.test(text)) return "nothing is accepting secure visitors";
    if (/Timed out/i.test(text)) return "the secure port never answered";
    if (/No route/i.test(text)) return "there's no path to that server";
    if (/IPv6/i.test(text)) return "this check only uses IPv4";
    return null;
  }
  if (label === "SSL certificate") {
    if (/^Valid$/i.test(text)) return "browsers will trust this certificate";
    if (/None presented|None \(HTTPS is off\)/i.test(text)) return "visitors will see a \"Not secure\" warning";
    if (/^Expired/i.test(text)) return "browsers will warn that the site isn't secure";
    if (/Not valid yet|Valid from /i.test(text)) return "browsers will warn that the site isn't secure";
    if (/Self-signed/i.test(text)) return "browsers will warn that the site isn't secure";
    if (/Doesn't cover/i.test(text)) return "browsers will warn that the site isn't secure";
    if (/Intermediate/i.test(text)) return "some browsers will warn that the site isn't secure";
    if (/Not trusted/i.test(text)) return "browsers will warn that the site isn't secure";
    if (/TLS 1\.2/i.test(text)) return "modern browsers refuse to connect";
    if (/Handshake failed/i.test(text)) return "the secure connection couldn't be set up";
    return null;
  }
  if (label === "HTTP") {
    const m = /HTTP (\d{3})/.exec(text);
    if (m) return httpGloss(Number(m[1]));
    if (/Connection refused/i.test(text)) return "nothing is accepting visitors on port 80";
    if (/Timed out/i.test(text)) return "the server never answered on port 80";
    if (/Too many redirects/i.test(text)) return "the site keeps sending visitors in circles";
    if (/Connection closed|No response/i.test(text)) return "the server hung up without sending a page";
    if (/Request failed/i.test(text)) return "the page request failed";
    return null;
  }
  return null;
}

/* ---------- Short note titles (amber notes under Up) ---------- */

/** Gloss for an amber note title such as "The page returned HTTP 404". */
export function noteGloss(text: string): string | null {
  const page = /^The page returned HTTP (\d{3})$/.exec(text);
  if (page) return httpGloss(Number(page[1]));
  if (/no SSL certificate/i.test(text)) return "visitors will see a \"Not secure\" warning";
  if (/port 443 doesn't answer/i.test(text)) return "the secure HTTPS port is closed or blocked";
  if (/self-signed/i.test(text)) return "browsers will warn that the site isn't secure";
  if (/different domain/i.test(text)) return "browsers will warn that the site isn't secure";
  if (/incomplete/i.test(text)) return "some browsers will warn that the site isn't secure";
  if (/isn't trusted/i.test(text)) return "browsers will warn that the site isn't secure";
  if (/outdated SSL/i.test(text)) return "modern browsers refuse to connect";
  if (/SSL handshake failed/i.test(text)) return "the secure connection couldn't be set up";
  if (/SSL certificate expired|isn't valid until|HTTPS isn't trusted/i.test(text)) return "browsers will warn that the site isn't secure";
  return null;
}

/** Every gloss this module can add, so only those are styled as a gloss. */
const KNOWN_GLOSSES = new Set<string>([
  ...Object.values(HTTP_GLOSS),
  "the site's server hit an error",
  "the page answered with an error",
  "the server answered with this status",
  ...Object.values(HEADLINE_GLOSS).filter((x): x is string => !!x),
  ...Object.values(DETAIL_GLOSS).filter((x): x is string => !!x),
]);
