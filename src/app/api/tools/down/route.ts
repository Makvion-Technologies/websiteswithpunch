import { checkUptime } from "@/lib/checks";
import { runTool } from "@/lib/tools/guard";
import { diagnoseHost } from "@/lib/tools/diagnose";
import { diagnosisLine, httpStatusDiagnosis } from "@/lib/tools/diagnosis";
import { friendlyNetError } from "@/lib/tools/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/tools/down?q=example.com: one request from our server, status code + time (cached 60 s).
 * A failed request is walked through DNS, connection, SSL and HTTP to say what is wrong with the
 * site (`diagnosis`), instead of a vague "unreachable".
 */
export function GET(req: Request) {
  return runTool(req, "down", 60, async (t) => {
    const r = await checkUptime(`https://${t.host}`);
    const base = {
      ok: r.status !== "error",
      status: r.status,
      statusCode: r.statusCode,
      latencyMs: r.latencyMs,
      finalUrl: r.finalUrl ?? null,
    };
    if (r.status === "up") return { ...base, error: null, diagnosis: null };
    if (r.status === "down" && r.statusCode) {
      const diagnosis = httpStatusDiagnosis(t.host, r.statusCode);
      return { ...base, error: diagnosisLine(diagnosis), diagnosis };
    }
    const diagnosis = await diagnoseHost(t.host, r.error);
    return { ...base, error: r.error ? diagnosisLine(diagnosis) || friendlyNetError(r.error) : null, diagnosis };
  });
}
