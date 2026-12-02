import { prisma } from "@/lib/prisma";
import { loadIncidents } from "@/lib/incidents-sql";
import { percentOf, uptimeDays } from "@/lib/uptime-days";
import type { AccountSite } from "@/lib/account-load";

export type OverviewIncident = { siteId: string; siteName: string; startedAt: string; durationMs: number | null; ongoing: boolean; reason: string | null };
export type OverviewExpiry = { siteId: string; siteName: string; kind: "SSL" | "Domain"; daysLeft: number };
export type Setup = { sites: boolean; channels: boolean; statusPage: boolean; report: boolean; cron: boolean };

const WEEK = 7 * 86_400_000;

/** Everything the overview shows beyond the account itself, in one parallel round trip. */
export async function loadOverview(userId: string, active: AccountSite[], weeklyReport: boolean, heartbeatsOn: boolean) {
  const ids = active.map((s) => s.id);
  const [days, found, channels, pages, hbs] = await Promise.all([
    uptimeDays(ids, 30),
    // Only the outages come back (computed in SQL), not every check row of the week.
    loadIncidents(ids, new Date(Date.now() - WEEK)),
    prisma.alertChannel.findMany({ where: { userId, enabled: true }, select: { kind: true, name: true } }),
    prisma.statusPage.count({ where: { userId } }),
    heartbeatsOn ? prisma.heartbeat.count({ where: { userId } }) : Promise.resolve(0),
  ]);
  const names = new Map(active.map((s) => [s.id, s.name]));
  const incidents: OverviewIncident[] = found
    .map((i) => ({
      siteId: i.siteId, siteName: names.get(i.siteId) ?? "Site", startedAt: i.startedAt.toISOString(),
      durationMs: i.endedAt ? i.endedAt.getTime() - i.startedAt.getTime() : null, ongoing: !i.endedAt,
      reason: i.error || (i.statusCode ? `HTTP ${i.statusCode}` : null),
    }))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const expiries: OverviewExpiry[] = active
    .flatMap((s) => [
      ...(s.sslDaysLeft != null ? [{ siteId: s.id, siteName: s.name, kind: "SSL" as const, daysLeft: s.sslDaysLeft }] : []),
      ...(s.domainDaysLeft != null ? [{ siteId: s.id, siteName: s.name, kind: "Domain" as const, daysLeft: s.domainDaysLeft }] : []),
    ])
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const setup: Setup = { sites: active.length > 0, channels: channels.length > 0, statusPage: pages > 0, report: weeklyReport, cron: hbs > 0 };
  return { uptime30: percentOf(days), incidents, expiries, channels, setup };
}
