import { remembered, runTool, type ToolLimits } from "@/lib/tools/guard";
import { domainFacts } from "@/lib/tools/domain-lookup";
import { lookupSslDiagnosed } from "@/lib/tools/ssl-lookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One row of the bulk checker: each domain in a list is its own request (the browser runs a few
 * at a time), so rows fill in as they finish and no single function runs long. Each domain counts
 * once against its own per-IP bucket (a full list of 20 fits twice a minute, 10 lists a day) and
 * against the shared ceiling on all tool checks.
 */
const BULK: ToolLimits = { scope: "tools-bulk", perMinute: 40, perDay: 200 };
const HOUR_MS = 3_600_000;

/** GET /api/tools/expiry?q=example.com: SSL expiry + domain expiry for one host (cached 10 min). */
export function GET(req: Request) {
  return runTool(
    req,
    "expiry",
    600,
    async (t) => {
      const [ssl, reg] = await Promise.all([
        lookupSslDiagnosed(t.host),
        // Subdomains of one domain share a registration: look it up once per hour.
        remembered(`rdap:${t.domain}`, HOUR_MS, () => domainFacts(t.domain), (v) => v.ok),
      ]);
      return {
        ssl: {
          ok: ssl.ok,
          issuer: ssl.issuer,
          validFrom: ssl.validFrom,
          expiresAt: ssl.expiresAt,
          daysLeft: ssl.daysLeft,
          trusted: ssl.trusted,
          trustError: ssl.trustError,
          error: ssl.error,
        },
        reg: { ok: reg.ok, expiresAt: reg.expiresAt, daysLeft: reg.daysLeft, registrar: reg.registrar, error: reg.error },
      };
    },
    BULK,
  );
}
