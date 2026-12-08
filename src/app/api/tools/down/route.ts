import { checkUptime } from "@/lib/checks";
import { runTool } from "@/lib/tools/guard";
import { diagnoseHostWithAnswers } from "@/lib/tools/diagnose";
import { diagnosisLine, downToolVerdict, httpStatusDiagnosis } from "@/lib/tools/diagnosis";
import { friendlyNetError } from "@/lib/tools/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/tools/down?q=example.com: one request from our server, status code + time (cached 60 s).
 * This is an uptime check: `verdict` says "up" when the server answers over HTTPS or plain HTTP
 * (5xx stays down), with SSL problems and 4xx answers as amber notes. A failed request is walked
 * through DNS, connection, SSL and HTTP to name the precise reason (`diagnosis`).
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
    if (r.status === "up") return { ...base, error: null, diagnosis: null, verdict: downToolVerdict({ host: t.host, httpsStatus: r.statusCode, result: "up", diagnosis: null }) };

    if (r.status === "down" && r.statusCode) {
      const diagnosis = httpStatusDiagnosis(t.host, r.statusCode);
      const verdict = downToolVerdict({ host: t.host, httpsStatus: r.statusCode, result: "down", diagnosis });
      return { ...base, error: diagnosisLine(diagnosis), diagnosis, verdict };
    }
    const { diagnosis, httpStatus, httpsStatus } = await diagnoseHostWithAnswers(t.host, r.error);
    const verdict = downToolVerdict({ host: t.host, httpsStatus: null, result: "error", diagnosis, httpStatus, httpsAnswer: httpsStatus });
    return { ...base, error: r.error ? diagnosisLine(diagnosis) || friendlyNetError(r.error) : null, diagnosis, verdict };
  });
}
