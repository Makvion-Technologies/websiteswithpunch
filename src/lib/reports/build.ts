import { prisma } from "@/lib/prisma";
import { loadCheckStats, loadIncidents } from "@/lib/incidents-sql";
import { percentOf } from "@/lib/uptime-days";

export type ReportSite = { id: string; name: string; url: string; uptime: number | null; incidents: number; downMs: number; avgMs: number | null };
export type ReportExpiry = { siteName: string; kind: "SSL" | "Domain"; date: string; daysLeft: number };
export type WeeklyReport = {
  from: string;
  to: string;
  sites: ReportSite[];
  uptime: number | null;
  incidents: number;
  expiries: ReportExpiry[];
  cronMissed: number;
};

const WEEK = 7 * 86_400_000;

/** Last 7 days for one user (same counting as site analytics). */
export async function buildWeeklyReport(userId: string, now = Date.now()): Promise<WeeklyReport> {
  const since = new Date(now - WEEK);
  const sites = await prisma.site.findMany({
    where: { userId, locked: false },
    select: { id: true, name: true, url: true, sslExpiresAt: true, domainExpiresAt: true },
    orderBy: { createdAt: "asc" },
  });
  const ids = sites.map((s) => s.id);
  // Counts and outages are computed in SQL: no check rows are downloaded for the week.
  const [stats, found, missed] = await Promise.all([
    loadCheckStats(ids, since),
    loadIncidents(ids, since),
    prisma.heartbeatEvent.count({ where: { kind: "down", at: { gte: since }, heartbeat: { userId } } }),
  ]);
  const statsBySite = new Map(stats.map((r) => [r.siteId, r]));
  const list: ReportSite[] = sites.map((s) => {
    const st = statsBySite.get(s.id);
    const inc = found.filter((i) => i.siteId === s.id);
    return {
      id: s.id, name: s.name, url: s.url,
      uptime: percentOf([{ total: st?.total ?? 0, up: st?.up ?? 0 }]),
      incidents: inc.length,
      downMs: inc.reduce((n, i) => n + (i.endedAt ? i.endedAt.getTime() - i.startedAt.getTime() : 0), 0),
      avgMs: st?.avgMs ?? null,
    };
  });
  const expiries: ReportExpiry[] = [];
  for (const s of sites) {
    for (const [kind, d] of [["SSL", s.sslExpiresAt], ["Domain", s.domainExpiresAt]] as const) {
      if (!d) continue;
      const daysLeft = Math.ceil((d.getTime() - now) / 86_400_000);
      if (daysLeft <= 30) expiries.push({ siteName: s.name, kind, date: d.toISOString().slice(0, 10), daysLeft });
    }
  }
  expiries.sort((a, b) => a.daysLeft - b.daysLeft);
  return {
    from: since.toISOString().slice(0, 10),
    to: new Date(now).toISOString().slice(0, 10),
    sites: list.sort((a, b) => (a.uptime ?? 101) - (b.uptime ?? 101)),
    uptime: percentOf(stats),
    incidents: list.reduce((n, s) => n + s.incidents, 0),
    expiries,
    cronMissed: missed,
  };
}
