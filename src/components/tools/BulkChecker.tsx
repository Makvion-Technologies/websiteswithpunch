"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { startTransition, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { TrackLink } from "@/components/analytics/TrackLink";
import { TopStrip } from "./ResultActions";
import { canDownloadExports } from "@/lib/exports";
import { IconLock } from "@/components/marketing/icons";
import { METER_FILL, METER_TEXT, METER_VARS, meterStyle } from "@/components/expiry-meters";
import { Sk } from "@/components/skeleton/Sk";
import { track } from "@/lib/analytics/track";
import { FAST_CHECKS } from "@/lib/monitor/config";
import { rememberPendingSite, rememberPendingSites, rememberToolFrom } from "@/lib/pending-site";
import { toolDashboardHref } from "@/lib/signup-link";
import { isAutomatedBrowser, queryFromSearch, sharedToolGet } from "@/lib/tools/auto-check";
import {
  BULK_CONCURRENCY,
  MAX_BULK,
  bulkCta,
  bulkSignupHref,
  domainPct,
  listError,
  parseDomainList,
  partHue,
  rowStatus,
  sortRows,
  sslPct,
  type BulkData,
  type BulkRow,
  type SortMode,
} from "@/lib/tools/bulk";
import { bulkTopCtaText, shortDate } from "@/lib/tools/cta";
import { StageChip, ToolStage } from "./ToolStage";

type Surface = "tool";

const LIMIT_NOTE = "Not checked: you've reached the check limit. Wait a minute and run the list again.";
const sizeTag = (n: number) => (n <= 5 ? "1-5" : n <= 10 ? "6-10" : "11-20");

/**
 * Bulk SSL + domain expiry checker. Each domain is its own GET to /api/tools/expiry, a few at a
 * time, so rows fill in as they finish. ?q=a.com,b.com pre-fills and runs it (shareable links,
 * and the domain carried over from the other tools).
 */
export function BulkChecker({ surface = "tool" }: { surface?: Surface }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [running, setRunning] = useState(false);
  const [limitHit, setLimitHit] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("entered");
  const seq = useRef(0);
  const area = useRef<HTMLDivElement>(null);
  const parsed = useMemo(() => parseDomainList(text), [text]);

  async function run(raw: string) {
    const list = parseDomainList(raw);
    const err = listError(list);
    if (err) return setError(err);
    const hosts = list.hosts;
    const id = ++seq.current;
    setText(hosts.join("\n"));
    setError(null);
    setLimitHit(null);
    setRunning(true);
    setRows(hosts.map((host) => ({ host, state: "pending" })));
    let next = 0;
    let stopped = false;
    const put = (row: BulkRow) => startTransition(() => setRows((prev) => prev.map((r) => (r.host === row.host ? row : r))));
    const worker = async () => {
      while (!stopped && next < hosts.length) {
        const host = hosts[next++];
        let row: BulkRow;
        try {
          const res = await sharedToolGet(`/api/tools/expiry?q=${encodeURIComponent(host)}`);
          if (res.status === 429) {
            stopped = true;
            setLimitHit(typeof res.data.error === "string" ? res.data.error : "You've run a lot of checks. Please wait a moment and try again.");
            row = { host, state: "error", error: LIMIT_NOTE };
          } else if (!res.ok) {
            row = { host, state: "error", error: typeof res.data.error === "string" ? res.data.error : "The check failed. Please try again." };
          } else {
            row = { host, state: "done", data: res.data as unknown as BulkData };
          }
        } catch {
          row = { host, state: "error", error: "Network error. Check your connection and try again." };
        }
        if (id !== seq.current) return;
        put(row);
      }
    };
    await Promise.all(Array.from({ length: Math.min(BULK_CONCURRENCY, hosts.length) }, worker));
    if (id !== seq.current) return;
    if (stopped) {
      startTransition(() =>
        setRows((prev) => prev.map((r) => (r.state === "pending" ? { host: r.host, state: "error", error: LIMIT_NOTE } : r))),
      );
    }
    setRunning(false);
    track("tool_check", { tool: "bulk", surface, size: sizeTag(hosts.length) });
    const url = new URL(window.location.href);
    url.searchParams.delete("url");
    url.searchParams.set("q", hosts.join(","));
    window.history.replaceState(null, "", url);
  }

  useEffect(() => {
    if (isAutomatedBrowser(navigator.userAgent, navigator.webdriver)) return;
    const start = queryFromSearch(window.location.search);
    if (!start) return;
    // After paint so the server HTML and first client render match; rAF also drops Strict Mode's first run.
    const frame = requestAnimationFrame(() => {
      void run(start.replace(/,/g, "\n"));
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (running) return;
    void run(text);
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.7) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    });
  }

  const id = `bulk-${surface}`;
  const count = parsed.total;
  const form = (
    <form onSubmit={submit} noValidate aria-busy={running}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">Domains</label>
        <span className={`text-xs tabular-nums ${count > MAX_BULK ? "font-medium text-danger" : "text-muted"}`} aria-live="polite">
          {count} of {MAX_BULK}
        </span>
      </div>
      <textarea
        id={id}
        name="q"
        rows={6}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={"example.com\nclient-site.co.uk\nshop.example.org"}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError(null);
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
        className={`mt-2 block min-h-[9.5rem] w-full resize-y rounded-none border bg-bg px-3 py-2.5 text-base leading-relaxed text-ink placeholder:text-muted/70 outline-none transition focus:ring-2 ${
          error ? "border-danger focus:ring-danger/20" : "border-rule focus:border-accent focus:ring-accent/20"
        }`}
      />
      <p id={`${id}-help`} className="mt-2 text-xs text-muted">
        One per line, or separated by commas. Full URLs are fine; we keep the hostname and drop duplicates.
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>
      )}
      <button
        type="submit"
        disabled={running}
        aria-busy={running}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 bg-accent px-6 text-sm font-medium text-white hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:min-w-[11rem]"
      >
        {running && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {running ? "Checking…" : rows.length ? "Check again" : "Check all domains"}
      </button>
    </form>
  );

  return (
    <div>
      <ToolStage className="mt-3" icon={<IconLock className="h-4 w-4" />} title="Bulk SSL & domain expiry" badge={<StageChip>Free · no signup</StageChip>}>
        {form}
      </ToolStage>
      <div ref={area} className="scroll-mt-24">
        {rows.length > 0 && (
          <BulkResults rows={rows} running={running} sort={sort} onSort={setSort} limitHit={limitHit} surface={surface} />
        )}
      </div>
    </div>
  );
}

function BulkResults({
  rows,
  running,
  sort,
  onSort,
  limitHit,
  surface,
}: {
  rows: BulkRow[];
  running: boolean;
  sort: SortMode;
  onSort: (m: SortMode) => void;
  limitHit: string | null;
  surface: Surface;
}) {
  const { data: session, status } = useSession();
  const [dlError, setDlError] = useState<string | null>(null);
  const [dlBusy, setDlBusy] = useState(false);
  const allowed = status === "authenticated" && canDownloadExports(session?.user);
  const locked = status === "unauthenticated" || (status === "authenticated" && !allowed);
  const hosts = rows.filter((r) => r.state === "done").map((r) => r.host);
  const done = rows.filter((r) => r.state !== "pending").length;
  const shown = sortRows(rows, sort);

  async function download() {
    setDlError(null);
    setDlBusy(true);
    try {
      const res = await fetch("/api/tools/expiry/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDlError(typeof data.error === "string" ? data.error : "The download failed. Please try again.");
        return;
      }
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `ssl-domain-expiry-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setDlError("Network error. Check your connection and try again.");
    } finally {
      setDlBusy(false);
    }
  }

  const bulkTop = bulkTopCtaText(hosts.length);

  function rememberList() {
    rememberToolFrom("bulk");
    if (!hosts.length) return;
    rememberPendingSite({ name: hosts[0], url: `https://${hosts[0]}` });
    rememberPendingSites(hosts.map((h) => ({ name: h, url: `https://${h}` })));
  }
  return (
    <section aria-label="Results" className="mt-8">
      {!running && bulkTop && (
        <TopStrip
          text={bulkTop}
          href={bulkSignupHref(hosts.length, hosts[0])}
          signedInHref={toolDashboardHref("bulk")}
          source={`${surface}-bulk-top`}
          onClick={rememberList}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {running ? `Checking ${rows.length} domains… ${done} done` : `${rows.length} domain${rows.length === 1 ? "" : "s"} checked`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Sort results" className="inline-flex border border-rule bg-surface text-xs font-medium">
            {(
              [
                ["entered", "As entered"],
                ["soonest", "Soonest expiry"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={sort === m}
                onClick={() => onSort(m)}
                className={`min-h-9 px-3 [&+&]:border-l [&+&]:border-rule ${sort === m ? "bg-accent text-white" : "text-muted hover:bg-bg hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {locked ? (
            <TrackLink
              href={status === "authenticated" ? "/plan" : bulkSignupHref(Math.max(hosts.length, 1), hosts[0])}
              source="csv_locked"
              onClick={rememberList}
              title="CSV export is included on a plan"
              className="inline-flex min-h-9 items-center gap-1.5 border border-rule bg-surface px-3 text-xs font-medium text-ink hover:border-accent hover:text-accent"
            >
              <IconLock className="h-3.5 w-3.5" />
              Paid plans
            </TrackLink>
          ) : (
            <button
              type="button"
              onClick={() => void download()}
              disabled={running || dlBusy || status === "loading"}
              className="inline-flex min-h-9 items-center gap-1.5 border border-rule bg-surface px-3 text-xs font-medium text-ink hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" strokeLinecap="square" />
              </svg>
              {dlBusy ? "Downloading…" : "Download CSV"}
            </button>
          )}
        </div>
      </div>
      {limitHit && <p role="alert" className="mt-3 text-sm font-medium text-danger">{limitHit}</p>}
      {dlError && <p role="alert" className="mt-3 text-sm font-medium text-danger">{dlError}</p>}
      <div className="mt-3 overflow-x-auto border border-rule bg-surface">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <caption className="sr-only">SSL certificate and domain registration expiry for each domain</caption>
          <thead>
            <tr className="border-b border-rule bg-bg text-[11px] font-medium uppercase tracking-wider text-muted">
              <th scope="col" className="sticky left-0 z-[1] bg-bg px-3 py-2.5 font-medium shadow-[inset_-1px_0_0_hsl(var(--rule))] sm:px-4">Domain</th>
              <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">SSL certificate</th>
              <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">Domain registration</th>
              <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <Row key={r.host} row={r} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Colours follow the share of time left: the certificate&apos;s own lifetime, or a one-year registration term. Always red at 7 days or fewer.
      </p>
      {!running && <BulkOffer rows={rows} surface={surface} />}
    </section>
  );
}

const CELL = "px-3 py-3 align-top sm:px-4";

function Row({ row }: { row: BulkRow }) {
  const head = (
    <th scope="row" className="sticky left-0 z-[1] max-w-[8.5rem] bg-surface px-3 py-3 text-left align-top text-[13px] font-medium text-ink sm:text-sm shadow-[inset_-1px_0_0_hsl(var(--rule))] sm:max-w-[13rem] sm:px-4">
      <span className="block break-all">{row.host}</span>
    </th>
  );
  if (row.state === "pending") {
    return (
      <tr className="border-t border-rule first:border-t-0" aria-busy="true">
        {head}
        <td className={CELL}><SkCell /></td>
        <td className={CELL}><SkCell /></td>
        <td className={CELL}><span className="sk inline-block text-xs">Renew soon</span></td>
      </tr>
    );
  }
  if (row.state === "error") {
    return (
      <tr className="border-t border-rule first:border-t-0">
        {head}
        <td colSpan={2} className={`${CELL} text-sm font-medium text-danger`}>{row.error}</td>
        <td className={CELL}><StatusPill label="Not checked" hue={null} /></td>
      </tr>
    );
  }
  const { ssl, reg } = row.data;
  const st = rowStatus(row.data);
  const sDays = ssl.ok ? ssl.daysLeft : null;
  const rDays = reg.ok ? reg.daysLeft : null;
  return (
    <tr className="border-t border-rule first:border-t-0">
      {head}
      <td className={CELL}>
        <ExpiryCell
          days={sDays}
          pct={sDays === null ? null : sslPct(ssl)}
          date={ssl.ok ? shortDate(ssl.expiresAt) : null}
          sub={ssl.ok ? ssl.issuer : null}
          note={ssl.ok ? (ssl.trusted ? null : ssl.trustError ?? "Not trusted by browsers.") : ssl.error ?? "No certificate found."}
        />
      </td>
      <td className={CELL}>
        <ExpiryCell
          days={rDays}
          pct={domainPct(rDays)}
          date={reg.ok ? shortDate(reg.expiresAt) : null}
          sub={reg.ok ? reg.registrar : null}
          note={reg.ok ? null : "No expiry date published by this registry."}
        />
      </td>
      <td className={CELL}><StatusPill label={st.label} hue={st.hue} /></td>
    </tr>
  );
}

function SkCell() {
  return (
    <div>
      <p className="font-display text-base font-medium"><Sk>000 days</Sk></p>
      <span className="sk mt-1.5 block h-1 w-24" />
      <p className="mt-1.5 text-xs"><Sk>12 Mar 2027 · Issuer</Sk></p>
    </div>
  );
}

function ExpiryCell({ days, pct, date, sub, note }: { days: number | null; pct: number | null; date: string | null; sub: string | null; note: string | null }) {
  const hue = partHue(pct, days);
  if (days === null || hue === null) {
    return (
      <div>
        <p className="font-display text-base font-medium text-muted">—</p>
        {note && <p className="mt-1 max-w-[14rem] text-xs leading-snug text-muted">{note}</p>}
      </div>
    );
  }
  const expired = days <= 0;
  return (
    <div className={METER_VARS} style={meterStyle(hue)}>
      <p className={`font-display text-base font-medium tabular-nums ${expired ? "text-danger" : METER_TEXT}`}>
        {expired ? "Expired" : `${days} day${days === 1 ? "" : "s"}`}
      </p>
      <span aria-hidden className="mt-1.5 block h-1 w-24 bg-rule">
        <span className="block h-full" style={{ width: `${Math.max(2, pct ?? 0)}%`, background: METER_FILL }} />
      </span>
      <p className="mt-1.5 text-xs text-muted">
        {date ?? "—"}
        {sub ? <span className="block max-w-[14rem] truncate" title={sub}>{sub}</span> : null}
      </p>
      {note && <p className="mt-1 max-w-[14rem] text-xs font-medium leading-snug text-danger">{note}</p>}
    </div>
  );
}

function StatusPill({ label, hue }: { label: string; hue: number | null }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap border border-rule px-2 py-0.5 text-xs font-medium text-ink ${METER_VARS}`} style={hue === null ? undefined : meterStyle(hue)}>
      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: hue === null ? "hsl(var(--muted))" : METER_FILL }} />
      {label}
    </span>
  );
}

const TONE = {
  calm: "border-rule border-l-accent bg-accent-soft",
  amber: "border-amber-300 border-l-amber-500 bg-amber-50 dark:border-amber-400/30 dark:border-l-amber-400 dark:bg-amber-400/10",
  red: "border-red-200 border-l-danger bg-red-50 dark:border-red-400/30 dark:border-l-red-400 dark:bg-red-400/10",
} as const;

/** The offer under the table: monitor the whole list, on the plan that fits it. */
function BulkOffer({ rows, surface }: { rows: BulkRow[]; surface: Surface }) {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const cta = bulkCta(rows, FAST_CHECKS);
  if (!cta) return null;
  const hosts = rows.filter((r) => r.state === "done").map((r) => r.host);
  const n = hosts.length;
  const remember = () => {
    rememberPendingSite({ name: hosts[0], url: `https://${hosts[0]}` });
    rememberPendingSites(hosts.map((h) => ({ name: h, url: `https://${h}` })));
    rememberToolFrom("bulk");
  };
  const label = signedIn
    ? n === 1 ? "Add it to my dashboard" : `Add all ${n} to my dashboard`
    : n === 1 ? "Monitor this site automatically" : `Monitor all ${n} sites automatically`;
  return (
    <aside aria-label="Monitor these sites" className={`mt-6 border border-l-[3px] px-4 py-3.5 sm:px-5 ${TONE[cta.tone]}`}>
      <p className="text-sm font-semibold text-ink sm:text-base">{cta.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{cta.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <TrackLink
          href={signedIn ? toolDashboardHref("bulk") : bulkSignupHref(n, hosts[0])}
          source={`${surface}-bulk`}
          onClick={remember}
          className="inline-flex min-h-10 w-full items-center justify-center bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
        >
          {label}
        </TrackLink>
        {!signedIn && (
          <Link href="/pricing" className="inline-flex min-h-9 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            See pricing
          </Link>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        {signedIn ? "We add as many as your plan has room for, and skip any you already monitor." : cta.fine}
      </p>
    </aside>
  );
}
