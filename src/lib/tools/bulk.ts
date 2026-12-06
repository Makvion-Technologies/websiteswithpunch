/**
 * Bulk SSL + domain expiry checker: parsing, plan fit, row status, sorting and CSV. Pure and
 * client-safe, so all of it is unit tested.
 */
import { THRESHOLDS } from "@/lib/alerts/plan";
import { expiryHue } from "@/lib/expiry-window";
import { PAID_PLAN_IDS, PLANS, type PaidPlan } from "@/lib/plans";
import { cleanSiteParam } from "@/lib/signup-link";

export const BULK_PATH = "/tools/bulk-ssl-domain-checker";
export const BULK_APP_PATH = "/dashboard/bulk-check";
/** Domains per run. Each one is two outbound lookups (TLS + RDAP). */
export const MAX_BULK = 20;
/** Lookups in flight from one browser at a time: keeps one run light on the free Vercel plan. */
export const BULK_CONCURRENCY = 4;
const MAX_INPUT = 6000;

export type ParsedList = { hosts: string[]; invalid: string[]; tooMany: boolean; total: number };

/** "https://Shop.Example.com/path?x" → "shop.example.com". Null when it isn't a public hostname. */
export function normalizeHost(raw: string): string | null {
  let s = raw.trim().toLowerCase();
  if (!s || s.length > 300) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^[^@/]*@/, "");
  s = s.split(/[/?#]/)[0].replace(/:\d*$/, "").replace(/\.$/, "");
  if (!s) return null;
  try {
    s = new URL(`https://${s}`).hostname; // IDN → punycode, rejects spaces and junk
  } catch {
    return null;
  }
  return cleanSiteParam(s);
}

/** Split on new lines, commas, semicolons or spaces; normalise, dedupe, keep the order typed. */
export function parseDomainList(text: string, max = MAX_BULK): ParsedList {
  const tokens = text.slice(0, MAX_INPUT).split(/[\s,;]+/).filter(Boolean);
  const seen = new Set<string>();
  const hosts: string[] = [];
  const invalid: string[] = [];
  for (const t of tokens) {
    const h = normalizeHost(t);
    if (!h) {
      if (invalid.length < 50 && !invalid.includes(t)) invalid.push(t.slice(0, 60));
      continue;
    }
    if (seen.has(h)) continue;
    seen.add(h);
    hosts.push(h);
  }
  return { hosts: hosts.slice(0, max), invalid, tooMany: hosts.length > max, total: hosts.length };
}

/** Red error text for the form, or null when the list can run. */
export function listError(p: ParsedList, max = MAX_BULK): string | null {
  if (p.invalid.length) {
    const shown = p.invalid.slice(0, 3).map((s) => `"${s}"`).join(", ");
    const more = p.invalid.length > 3 ? ` and ${p.invalid.length - 3} more` : "";
    return `${p.invalid.length === 1 ? "This doesn't" : "These don't"} look like a domain: ${shown}${more}. Use one domain per line, e.g. example.com.`;
  }
  if (p.tooMany) return `You can check up to ${max} domains at once (you entered ${p.total}). Remove a few and try again.`;
  if (!p.hosts.length) return "Enter at least one domain, e.g. example.com.";
  return null;
}

/** Smallest self-serve plan that covers n sites (Starter 10, Pro 30, Business 100). */
export function planForSites(n: number): PaidPlan {
  return PAID_PLAN_IDS.find((id) => PLANS[id].siteLimit >= n) ?? "business";
}

/** Signup for the plan that fits the list, carrying the first host (the rest go via localStorage). */
export function bulkSignupHref(n: number, firstHost?: string | null): string {
  const q = new URLSearchParams({ plan: planForSites(n) });
  const host = firstHost ? cleanSiteParam(firstHost) : null;
  if (host) q.set("site", host);
  q.set("from", "bulk");
  return `/signup?${q.toString()}`;
}

// ---- Rows -------------------------------------------------------------------------------------

export type SslPart = {
  ok: boolean;
  issuer: string | null;
  validFrom: string | null;
  expiresAt: string | null;
  daysLeft: number | null;
  trusted: boolean;
  trustError: string | null;
  error: string | null;
};
export type DomainPart = {
  ok: boolean;
  expiresAt: string | null;
  daysLeft: number | null;
  registrar: string | null;
  error: string | null;
};
export type BulkData = { host: string; domain: string; checkedAt: string; ssl: SslPart; reg: DomainPart };

export type BulkRow =
  | { host: string; state: "pending" }
  | { host: string; state: "done"; data: BulkData }
  | { host: string; state: "error"; error: string };

const DAY_MS = 86_400_000;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Share of the certificate's own lifetime (valid from → expires) still left, 0–100. */
export function sslPct(s: Pick<SslPart, "validFrom" | "expiresAt" | "daysLeft">): number | null {
  const days = num(s.daysLeft);
  if (days === null) return null;
  if (days <= 0) return 0;
  const from = s.validFrom ? Date.parse(s.validFrom) : NaN;
  const to = s.expiresAt ? Date.parse(s.expiresAt) : NaN;
  const life = (to - from) / DAY_MS;
  if (!Number.isFinite(life) || life <= 0) return 100;
  return Math.max(1, Math.min(100, Math.round((days / life) * 100)));
}

/** Share of a one-year registration term left (most domains renew yearly), 0–100. */
export function domainPct(daysLeft: number | null): number | null {
  const days = num(daysLeft);
  if (days === null) return null;
  if (days <= 0) return 0;
  return Math.max(1, Math.min(100, Math.round((days / 365) * 100)));
}

/** Hue on the dashboard's smooth green → red scale (expiryHue), or null when there's no date. */
export function partHue(pct: number | null, days: number | null): number | null {
  return pct === null || days === null ? null : expiryHue(pct, days);
}

export type RowTone = "ok" | "soon" | "urgent" | "unknown";
export type RowStatus = { tone: RowTone; label: string; days: number | null; hue: number | null };

const SOON = THRESHOLDS[0];
const URGENT = THRESHOLDS[1];

/** Soonest of the two dates for a finished row. */
export function soonestDays(d: BulkData): number | null {
  const s = d.ssl.ok ? num(d.ssl.daysLeft) : null;
  const r = d.reg.ok ? num(d.reg.daysLeft) : null;
  if (s === null) return r;
  if (r === null) return s;
  return Math.min(s, r);
}

export function rowStatus(d: BulkData): RowStatus {
  const sDays = d.ssl.ok ? num(d.ssl.daysLeft) : null;
  const rDays = d.reg.ok ? num(d.reg.daysLeft) : null;
  const sHue = partHue(sDays === null ? null : sslPct(d.ssl), sDays);
  const rHue = partHue(rDays === null ? null : domainPct(rDays), rDays);
  const hues = [sHue, rHue].filter((h): h is number => h !== null);
  const hue = hues.length ? Math.min(...hues) : null;
  const days = soonestDays(d);
  if (d.ssl.ok && sDays !== null && sDays > 0 && d.ssl.trusted === false) {
    return { tone: "urgent", label: "SSL not trusted", days, hue: 0 };
  }
  if (days === null) return { tone: "unknown", label: d.ssl.ok || d.reg.ok ? "Partly checked" : "Couldn't check", days, hue: null };
  if (days <= 0) return { tone: "urgent", label: "Expired", days, hue: 0 };
  if (days <= URGENT) return { tone: "urgent", label: "Renew now", days, hue };
  if (days <= SOON) return { tone: "soon", label: "Renew soon", days, hue };
  return { tone: "ok", label: "OK", days, hue };
}

export type SortMode = "entered" | "soonest";

/** Soonest expiry first; rows without a date (or still checking) keep their order at the end. */
export function sortRows(rows: BulkRow[], mode: SortMode): BulkRow[] {
  if (mode === "entered") return rows;
  const key = (r: BulkRow) => (r.state === "done" ? soonestDays(r.data) : null);
  return rows
    .map((r, i) => ({ r, i, k: key(r) }))
    .sort((a, b) => {
      if (a.k === null && b.k === null) return a.i - b.i;
      if (a.k === null) return 1;
      if (b.k === null) return -1;
      return a.k - b.k || a.i - b.i;
    })
    .map((x) => x.r);
}

// ---- CSV ---------------------------------------------------------------------------------------

/** One CSV cell: quoted, and spreadsheet formulas neutralised (CSV injection). */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const isoDay = (iso: string | null) => (iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toISOString().slice(0, 10) : "");

export function toCsv(rows: BulkRow[]): string {
  const head = ["domain", "ssl_days_left", "ssl_expires", "ssl_issuer", "ssl_trusted", "domain_days_left", "domain_expires", "registrar", "status", "note"];
  const lines = [head.map(csvCell).join(",")];
  for (const r of rows) {
    if (r.state === "pending") continue;
    if (r.state === "error") {
      lines.push([r.host, "", "", "", "", "", "", "", "Couldn't check", r.error].map(csvCell).join(","));
      continue;
    }
    const { ssl, reg } = r.data;
    const st = rowStatus(r.data);
    lines.push(
      [
        r.host,
        ssl.ok ? ssl.daysLeft : "",
        ssl.ok ? isoDay(ssl.expiresAt) : "",
        ssl.ok ? ssl.issuer ?? "" : "",
        ssl.ok ? (ssl.trusted ? "yes" : "no") : "",
        reg.ok ? reg.daysLeft : "",
        reg.ok ? isoDay(reg.expiresAt) : "",
        reg.ok ? reg.registrar ?? "" : "",
        st.label,
        [ssl.ok ? ssl.trustError : ssl.error, reg.ok ? null : reg.error].filter(Boolean).join(" "),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

// ---- Offer under the table ------------------------------------------------------------------------

export type BulkCta = { tone: "calm" | "amber" | "red"; title: string; body: string; fine: string; plan: PaidPlan; count: number };

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Worded from the results; claims stay within the product (daily expiry checks, 30/7/1-day emails). */
export function bulkCta(rows: BulkRow[], fast: boolean): BulkCta | null {
  const done = rows.filter((r): r is Extract<BulkRow, { state: "done" }> => r.state === "done");
  // Rows that came back with a result are the ones we can monitor (invalid hosts are left out).
  const count = done.length;
  if (!count) return null;
  const statuses = done.map((r) => rowStatus(r.data));
  const urgent = statuses.filter((s) => s.tone === "urgent").length;
  const soon = statuses.filter((s) => s.tone === "soon").length;
  const plan = planForSites(count);
  const tone = urgent ? "red" : soon ? "amber" : "calm";
  const title = urgent
    ? `${plural(urgent, "site")} of ${count} ${urgent === 1 ? "needs" : "need"} attention now.`
    : soon
      ? `${plural(soon, "site")} of ${count} ${soon === 1 ? "expires" : "expire"} within ${SOON} days.`
      : `Nothing in this list expires in the next ${SOON} days.`;
  const body = `Monitor all ${plural(count, "site")} and we check SSL and domain expiry every day, email you ${THRESHOLDS.slice(0, -1).join(", ")} and ${THRESHOLDS[THRESHOLDS.length - 1]} day before each renewal, and check uptime ${fast ? "every minute" : "once a day"}.`;
  const p = PLANS[plan];
  const fine =
    plan === "starter"
      ? `Starter covers up to ${p.siteLimit} sites: 30 days free, card required, then $${p.price}/mo. Cancel anytime in the trial and pay nothing.`
      : `${p.name} covers up to ${p.siteLimit} sites for $${p.price}/mo. Starter covers ${PLANS.starter.siteLimit} sites with a 30-day free trial.`;
  return { tone, title, body, fine, plan, count };
}
