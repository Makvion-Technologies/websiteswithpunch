import { runTool } from "@/lib/tools/guard";
import { domainFacts } from "@/lib/tools/domain-lookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/tools/domain?q=example.com: registrar and expiry from RDAP (WHOIS fallback), cached 1 h. */
export function GET(req: Request) {
  return runTool(req, "domain", 3600, async (t) => domainFacts(t.domain));
}
