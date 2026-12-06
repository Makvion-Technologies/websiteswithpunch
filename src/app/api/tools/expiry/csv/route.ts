import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { exportDenial, parseExportRows } from "@/lib/exports";
import { prisma } from "@/lib/prisma";
import { clientIp, HOUR, rateLimit, tooMany } from "@/lib/rate-limit";
import { toCsv } from "@/lib/tools/bulk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/tools/expiry/csv — paid, trial and legacy Free accounts can download the bulk
 * checker's results as a CSV. Guests and accounts with no plan are refused.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    const d = exportDenial(null, false)!;
    return NextResponse.json({ error: d.error, code: d.code }, { status: d.status });
  }

  const limited = await rateLimit([
    { key: `export-csv:user:${session.user.id}`, limit: 30, windowMs: HOUR },
    { key: `export-csv:ip:${clientIp(req)}`, limit: 60, windowMs: HOUR },
  ]);
  if (!limited.ok) return tooMany(limited.retryAfterSec, "You've downloaded a lot of files. Please try again later.");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { plan: true, dodoStatus: true, legacyFree: true },
  });
  const denied = exportDenial(user, true);
  if (denied) return NextResponse.json({ error: denied.error, code: denied.code }, { status: denied.status });

  const rows = parseExportRows(await req.json().catch(() => null));
  if (!rows) return NextResponse.json({ error: "That export was not valid.", code: "INVALID" }, { status: 400 });

  const csv = toCsv(rows);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ssl-domain-expiry-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
