import { PreviewFrame } from "@/components/marketing/PreviewFrame";
import { ReplicaSiteCard } from "@/components/marketing/ReplicaSiteCard";
import type { PreviewSite } from "@/components/marketing/preview-data";

/** Two full cards, then the top of the third fading out (same treatment as the homepage replica). */
const FADE = "max-h-[52px] overflow-hidden [mask-image:linear-gradient(black_55%,transparent)]";

/** Inert copy of /dashboard/monitors with example client sites (real SiteCard markup via ReplicaSiteCard). */
export function MonitorsPanel({ sites, plan, active, limit, label }: { sites: PreviewSite[]; plan: string; active: number; limit: number; label: string }) {
  return (
    <PreviewFrame url="websiteswithpunch.com/dashboard/monitors" label={label}>
      <div className="px-4 pb-1 pt-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-display text-2xl font-medium text-ink">Monitors</p>
            <p className="mt-1 text-sm text-muted">
              <span className="font-medium text-ink">{plan}</span> · {active}/{limit} active. Each site gets uptime, SSL and domain checks.
            </p>
          </div>
          <span className="inline-flex shrink-0 self-start bg-solid px-4 py-2 text-sm font-medium text-solid-fg">Add site</span>
        </div>
        <div className="mt-5 space-y-4">
          {sites.slice(0, 3).map((s, i) => (
            <ReplicaSiteCard key={s.url} site={s} className={i === 2 ? FADE : ""} />
          ))}
        </div>
      </div>
    </PreviewFrame>
  );
}

export type RenewalRow = { host: string; ssl: number | null; domain: number | null };

function tone(days: number | null) {
  if (days == null) return "text-muted";
  if (days <= 7) return "text-rose-700 dark:text-rose-300";
  if (days <= 30) return "text-amber-800 dark:text-amber-200";
  return "text-ink";
}

function bar(days: number | null) {
  if (days == null) return "bg-rule";
  if (days <= 7) return "bg-rose-500";
  if (days <= 30) return "bg-amber-500";
  return "bg-emerald-500";
}

function Days({ days }: { days: number | null }) {
  const pct = days == null ? 0 : Math.max(4, Math.min(100, Math.round((days / 365) * 100)));
  return (
    <div className="min-w-0">
      <p className={"font-display text-sm font-medium tabular-nums sm:text-base " + tone(days)}>{days == null ? "—" : days + " days"}</p>
      <span aria-hidden className="mt-1.5 block h-1 w-full max-w-24 bg-rule">
        <span className={"block h-full " + bar(days)} style={{ width: pct + "%" }} />
      </span>
    </div>
  );
}

/** Inert copy of the bulk SSL & domain checker results, sorted by soonest expiry. */
export function RenewalsPanel({ rows, label }: { rows: RenewalRow[]; label: string }) {
  const soonest = (r: RenewalRow) => Math.min(r.ssl ?? 9999, r.domain ?? 9999);
  const sorted = [...rows].sort((a, b) => soonest(a) - soonest(b));
  const cols = "grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 px-3 sm:px-4";
  return (
    <PreviewFrame url="websiteswithpunch.com/tools/bulk-ssl-domain-checker" label={label}>
      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{rows.length} domains checked</p>
          <span className="inline-flex border border-rule bg-surface text-xs font-medium">
            <span className="px-3 py-2 text-muted">As entered</span>
            <span className="border-l border-rule bg-accent px-3 py-2 text-white">Soonest expiry</span>
          </span>
        </div>
        <div className="mt-3 border border-rule bg-surface">
          <div className={cols + " bg-bg py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted"}>
            <span>Domain</span>
            <span>SSL</span>
            <span><span className="sm:hidden">Reg.</span><span className="hidden sm:inline">Registration</span></span>
          </div>
          {sorted.map((r) => (
            <div key={r.host} className={cols + " items-center border-t border-rule py-3"}>
              <span className="truncate text-[13px] font-medium text-ink sm:text-sm">{r.host}</span>
              <Days days={r.ssl} />
              <Days days={r.domain} />
            </div>
          ))}
        </div>
      </div>
    </PreviewFrame>
  );
}
