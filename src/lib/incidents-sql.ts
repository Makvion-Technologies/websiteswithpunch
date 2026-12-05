import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** One outage: a run of consecutive down/error checks and the first healthy check after it. */
export type SqlIncident = {
  siteId: string;
  startedAt: Date;
  /** First check after the run that wasn't down/error; null while the run is still open. */
  endedAt: Date | null;
  /** Latest non-null HTTP status / error message seen during the run (same as buildIncidents). */
  statusCode: number | null;
  error: string | null;
};

type Row = { siteId: string; startedAt: Date; endedAt: Date | null; statusCode: number | null; error: string | null };

/**
 * Incidents since `since` for the given sites, computed inside Postgres.
 *
 * The dashboard overview and the weekly report used to download every check row of the last 7
 * days (one per minute per site, so up to ~10,000 rows per site) just to find a handful of
 * outages in JavaScript. This returns only the outages: same rule as `buildIncidents` (a run of
 * "down"/"error" rows ends at the next other row), a few rows instead of thousands.
 */
export async function loadIncidents(siteIds: string[], since: Date): Promise<SqlIncident[]> {
  if (!siteIds.length) return [];
  const rows = await prisma.$queryRaw<Row[]>`
    WITH w AS (
      SELECT id, "siteId", "checkedAt", "statusCode", error,
             status IN ('down', 'error') AS bad,
             LAG(status IN ('down', 'error')) OVER (PARTITION BY "siteId" ORDER BY "checkedAt", id) AS prev_bad
      FROM "CheckResult"
      WHERE "siteId" IN (${Prisma.join(siteIds)}) AND "checkedAt" >= ${since}
    ), r AS (
      SELECT *, SUM(CASE WHEN bad AND prev_bad IS NOT TRUE THEN 1 ELSE 0 END)
                  OVER (PARTITION BY "siteId" ORDER BY "checkedAt", id) AS run
      FROM w
    ), runs AS (
      SELECT "siteId", MIN("checkedAt") AS "startedAt", MAX("checkedAt") AS "lastBadAt",
             (array_agg("statusCode" ORDER BY "checkedAt" DESC, id DESC) FILTER (WHERE "statusCode" IS NOT NULL))[1] AS "statusCode",
             (array_agg(error ORDER BY "checkedAt" DESC, id DESC) FILTER (WHERE error IS NOT NULL))[1] AS error
      FROM r WHERE bad GROUP BY "siteId", run
    )
    SELECT runs."siteId", runs."startedAt", runs."statusCode", runs.error,
           (SELECT MIN(c."checkedAt") FROM "CheckResult" c
             WHERE c."siteId" = runs."siteId" AND c."checkedAt" > runs."lastBadAt" AND c.status NOT IN ('down', 'error')) AS "endedAt"
    FROM runs
    ORDER BY runs."startedAt" ASC`;
  return rows;
}

export type SiteCheckStats = { siteId: string; total: number; up: number; avgMs: number | null };

/**
 * Per-site check count, up count and mean latency (rows with a latency above 0) since `since`.
 * Roll-up rows count as `samples` checks (NULL = one), so compacted history gives the same %.
 */
export async function loadCheckStats(siteIds: string[], since: Date): Promise<SiteCheckStats[]> {
  if (!siteIds.length) return [];
  const rows = await prisma.$queryRaw<Array<{ siteId: string; total: bigint; up: bigint; avgMs: number | null }>>`
    SELECT "siteId", SUM(COALESCE(samples, 1)) AS total,
           COALESCE(SUM(COALESCE(samples, 1)) FILTER (WHERE status = 'up'), 0) AS up,
           (SUM("latencyMs"::float8 * COALESCE(samples, 1)) FILTER (WHERE "latencyMs" > 0)
             / NULLIF(SUM(COALESCE(samples, 1)) FILTER (WHERE "latencyMs" > 0), 0)) AS "avgMs"
    FROM "CheckResult"
    WHERE "siteId" IN (${Prisma.join(siteIds)}) AND "checkedAt" >= ${since}
    GROUP BY "siteId"`;
  return rows.map((r) => ({ siteId: r.siteId, total: Number(r.total), up: Number(r.up), avgMs: r.avgMs == null ? null : Math.round(r.avgMs) }));
}
