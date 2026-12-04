/**
 * Turn a free-typed query into a "Check <host>" option for the /is-down hub.
 * Uses the same tldts-backed normalizer as site URLs when it is available;
 * otherwise a light preview so the dropdown can update on the first keystroke.
 */
import type { SearchHit } from "./search";

export type HostNormalizer = (input: string) => { hostname: string };

const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

/**
 * Best-effort host from a typed URL or domain: strip scheme, www, path,
 * query, hash, trailing slashes and dots, and lowercase. Returns null when
 * the text does not yet look like a hostname with a real TLD shape.
 */
export function previewTypedHost(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let withScheme = trimmed;
  if (!/^https?:\/\//i.test(withScheme)) withScheme = `https://${withScheme}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;

  let hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (hostname.startsWith("[") && hostname.endsWith("]")) return null;
  hostname = hostname.replace(/^www\./, "");

  if (!hostname.includes(".") || hostname.includes("..")) return null;
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return null;
  if (IPV4_RE.test(hostname) || hostname.includes(":")) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(hostname)) {
    return null;
  }

  const tld = hostname.slice(hostname.lastIndexOf(".") + 1);
  if (tld.length < 2 || !/^[a-z]{2,}$/.test(tld)) return null;

  return hostname;
}

/**
 * Registrable, www-stripped host when `normalize` accepts the query;
 * otherwise the preview host (or null). Pass `normalizeSiteUrl` once tldts is loaded.
 */
export function checkHostFromQuery(query: string, normalize?: HostNormalizer): string | null {
  const raw = query.trim();
  if (!raw) return null;
  if (normalize) {
    try {
      return normalize(raw).hostname;
    } catch {
      return null;
    }
  }
  return previewTypedHost(raw);
}

/** Offer "Check <host>" unless that host is already a listed type-ahead hit. */
export function offerCheckHost(host: string | null, hits: SearchHit[]): string | null {
  if (!host) return null;
  if (hits.some((h) => h.host === host)) return null;
  return host;
}
