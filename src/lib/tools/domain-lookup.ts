import { checkDomainExpiry } from "@/lib/checks-domain";

/** Registrar and expiry for a registrable domain (RDAP, WHOIS fallback), as the free tools show it. */
export async function domainFacts(domain: string) {
  const r = await checkDomainExpiry(`https://${domain}`);
  return {
    ok: Boolean(r.expiresAt),
    expiresAt: r.expiresAt?.toISOString() ?? null,
    daysLeft: r.daysLeft,
    registrar: r.registrar ?? null,
    registeredAt: r.registeredAt?.toISOString() ?? null,
    source: r.expiresAt ? r.source ?? null : null,
    error: r.expiresAt
      ? null
      : "This registry didn't publish an expiry date we could read. Some country-code domains (for example .io or .de) don't share it publicly.",
  };
}
