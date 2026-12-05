/**
 * Check history compaction (daily cron). Keeps Neon's free 0.5 GB storage comfortable.
 *
 * Fast checks store one roll-up row per site per hour. After COMPACT_AFTER_DAYS, each run of
 * consecutive "up" rows within one UTC day becomes a single row: samples and failures are summed,
 * latency is the sample-weighted mean, and the row keeps the run's FIRST check time. Down/error
 * rows are never touched, so outages, incident start/end times and the first healthy check
 * after an outage stay exact. Uptime % everywhere weighs rows by `samples` (a NULL means one
 * check), so the numbers are the same before and after compaction.
 */
import { prisma } from "@/lib/prisma";

export const COMPACT_AFTER_DAYS = 7;
/** Longest analytics range is 90 days; one extra day covers its day-aligned start. */
export const RETENTION_DAYS = 91;
/** Bounded work per cron run (the first run after deploy catches up over a few days). */
export const MAX_GROUPS_PER_RUN = 20_000;
const DAY_MS = 86_400_000;

/** Rows checked before this instant (start of a UTC day) may be compacted. */
export function compactBefore(now = Date.now()): Date {
  const d = new Date(now - COMPACT_AFTER_DAYS * DAY_MS);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function retentionCutoff(now = Date.now()): Date {
  return new Date(now - RETENTION_DAYS * DAY_MS);
}

export type HistoryRow = {
  id: string;
  siteId: string;
  status: string;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
  checkedAt: Date;
  samples: number | null;
  failures: number | null;
};

export type CompactedRow = Omit<HistoryRow, "id"> & { replaces: string[] };

export const failedNote = (failures: number, samples: number) =>
  failures > 0 ? `${failures} of ${samples} checks failed` : null;

/**
 * Reference implementation of the SQL below (used by tests): rows of ONE site, any order,
 * all older than compactBefore(). Returns the merged rows (only groups of 2+ rows).
 */
export function planCompaction(rows: HistoryRow[]): CompactedRow[] {
  const sorted = [...rows].sort((a, b) => a.checkedAt.getTime() - b.checkedAt.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const out: CompactedRow[] = [];
  let run: HistoryRow[] = [];
  const flush = () => {
    if (run.length > 1) {
      const samples = run.reduce((n, r) => n + (r.samples ?? 1), 0);
      const failures = run.reduce((n, r) => n + (r.failures ?? 0), 0);
      const withMs = run.filter((r) => r.latencyMs != null);
      const w = withMs.reduce((n, r) => n + (r.samples ?? 1), 0);
      const latencyMs = w ? Math.round(withMs.reduce((n, r) => n + (r.latencyMs as number) * (r.samples ?? 1), 0) / w) : null;
      const last = run[run.length - 1];
      out.push({
        siteId: run[0].siteId, status: "up", statusCode: last.statusCode, latencyMs,
        error: failedNote(failures, samples), checkedAt: run[0].checkedAt, samples, failures, replaces: run.map((r) => r.id),
      });
    }
    run = [];
  };
  const day = (d: Date) => d.toISOString().slice(0, 10);
  for (const r of sorted) {
    if (r.status !== "up" || (run.length && day(run[0].checkedAt) !== day(r.checkedAt))) flush();
    if (r.status === "up") run.push(r);
  }
  flush();
  return out;
}

/**
 * Merge old hourly "up" runs into one row per run per UTC day, inside Postgres, in one atomic
 * statement (data-modifying CTEs). Returns rows removed and rows written.
 */
export async function compactHistory(now = Date.now()): Promise<{ removed: number; written: number }> {
  const before = compactBefore(now);
  const from = retentionCutoff(now);
  const res = await prisma.$queryRaw<Array<{ removed: bigint; written: bigint }>>`
    WITH w AS (
      SELECT id, "siteId", status, "statusCode", "latencyMs", "checkedAt", samples, failures,
             date_trunc('day', "checkedAt") AS d,
             SUM(CASE WHEN status <> 'up' THEN 1 ELSE 0 END)
               OVER (PARTITION BY "siteId" ORDER BY "checkedAt", id) AS grp
      FROM "CheckResult"
      WHERE "checkedAt" >= ${from} AND "checkedAt" < ${before}
    ), g AS (
      SELECT "siteId",
             MIN("checkedAt") AS at,
             array_agg(id) AS ids,
             SUM(COALESCE(samples, 1))::int AS n,
             SUM(COALESCE(failures, 0))::int AS f,
             ROUND(SUM("latencyMs"::float8 * COALESCE(samples, 1)) FILTER (WHERE "latencyMs" IS NOT NULL)
                   / NULLIF(SUM(COALESCE(samples, 1)) FILTER (WHERE "latencyMs" IS NOT NULL), 0))::int AS ms,
             (array_agg("statusCode" ORDER BY "checkedAt" DESC, id DESC))[1] AS code
      FROM w
      WHERE status = 'up'
      GROUP BY "siteId", d, grp
      HAVING COUNT(*) > 1
      ORDER BY MIN("checkedAt")
      LIMIT ${MAX_GROUPS_PER_RUN}
    ), del AS (
      DELETE FROM "CheckResult" WHERE id IN (SELECT unnest(ids) FROM g) RETURNING 1
    ), ins AS (
      INSERT INTO "CheckResult" (id, "siteId", status, "statusCode", "latencyMs", error, "checkedAt", samples, failures)
      SELECT 'cmp' || replace(gen_random_uuid()::text, '-', ''), "siteId", 'up', code, ms,
             CASE WHEN f > 0 THEN f || ' of ' || n || ' checks failed' ELSE NULL END, at, n, f
      FROM g
      RETURNING 1
    )
    SELECT (SELECT COUNT(*) FROM del) AS removed, (SELECT COUNT(*) FROM ins) AS written`;
  return { removed: Number(res[0]?.removed ?? 0), written: Number(res[0]?.written ?? 0) };
}
