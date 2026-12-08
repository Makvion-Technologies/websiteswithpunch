"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useId, useRef, useState } from "react";
import { TrackLink } from "@/components/analytics/TrackLink";
import { track } from "@/lib/analytics/track";
import { byCadence } from "@/lib/monitor/config";
import { toolDashboardHref, trialSignupHref } from "@/lib/signup-link";
import { rememberToolFrom } from "@/lib/pending-site";
import {
  PERIODS,
  PERIOD_NOTE,
  PERIOD_ORDER,
  PRESETS,
  type DowntimeUnit,
  type PeriodId,
  downtimeSeconds,
  formatDuration,
  formatUptime,
  parseDowntime,
  parseUptimePercent,
} from "@/lib/tools/sla";

type Mode = "uptime" | "downtime";

const INPUT =
  "block w-full min-w-0 rounded-none border bg-bg px-3 py-3 text-base text-ink placeholder:text-muted/70 outline-none transition focus:ring-2";
const OK = "border-rule focus:border-accent focus:ring-accent/20";
const BAD = "border-danger focus:ring-danger/20";

/**
 * Instant, fully client-side uptime / SLA calculator. Default 99.9% is the same on the server
 * and the client, so the first paint never hydrates into a different result.
 */
export function SlaCalculator({ ctaBody }: { ctaBody: string }) {
  const signedIn = useSession().status === "authenticated";
  const [mode, setMode] = useState<Mode>("uptime");
  const [uptimeInput, setUptimeInput] = useState("99.9");
  const [downInput, setDownInput] = useState("");
  const [unit, setUnit] = useState<DowntimeUnit>("minutes");
  const [period, setPeriod] = useState<PeriodId>("month");
  const uptimeId = useId();
  const downId = useId();
  const tracked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function markCalculated() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (tracked.current) return;
      tracked.current = true;
      track("tool_check", { tool: "uptime", surface: "tool" });
    }, 800);
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const uptimeParse = parseUptimePercent(uptimeInput);
  const downParse = parseDowntime(downInput, unit, period);

  const uptimeOk = mode === "uptime" && uptimeParse.ok;
  const downOk = mode === "downtime" && downParse.ok;
  const showError = mode === "uptime" ? !uptimeParse.ok : Boolean(downInput.trim()) && !downParse.ok;
  const error = showError ? (mode === "uptime" && !uptimeParse.ok ? uptimeParse.error : !downParse.ok ? downParse.error : null) : null;

  const percent = uptimeOk ? uptimeParse.value : downOk ? downParse.value.uptime : null;

  function pickPreset(p: number) {
    setMode("uptime");
    setUptimeInput(String(p));
    markCalculated();
  }

  return (
    <div>
      <div className="grid grid-cols-2 border border-rule bg-surface text-sm" role="tablist" aria-label="Calculator mode">
        {(
          [
            ["uptime", "From uptime %"],
            ["downtime", "From downtime"],
          ] as const
        ).map(([id, label]) => {
          const on = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setMode(id)}
              className={`min-h-11 px-3 text-center font-medium transition-colors [&+&]:border-l [&+&]:border-rule ${
                on ? "bg-accent text-white" : "text-muted hover:bg-bg hover:text-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {mode === "uptime" ? (
        <div className="mt-5">
          <label htmlFor={uptimeId} className="text-sm font-medium text-ink">
            Uptime percentage
          </label>
          <input
            id={uptimeId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            placeholder="99.9"
            value={uptimeInput}
            onChange={(e) => {
              setUptimeInput(e.target.value);
              markCalculated();
            }}
            aria-invalid={showError}
            aria-describedby={showError ? `${uptimeId}-error` : `${uptimeId}-hint`}
            className={`mt-2 ${INPUT} ${showError ? BAD : OK}`}
          />
          <p id={`${uptimeId}-hint`} className="mt-2 text-xs text-muted">
            Type a target such as 99.9, or pick one below.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const on = uptimeOk && uptimeParse.value === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => pickPreset(p)}
                  aria-pressed={on}
                  className={`inline-flex min-h-9 items-center border px-2.5 text-xs font-medium tabular-nums sm:text-sm ${
                    on ? "border-accent bg-accent text-white" : "border-rule bg-bg text-ink hover:border-accent hover:text-accent"
                  }`}
                >
                  {formatUptime(p)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <label htmlFor={downId} className="text-sm font-medium text-ink">
            Downtime
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id={downId}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. 43"
              value={downInput}
              onChange={(e) => {
                setDownInput(e.target.value);
                markCalculated();
              }}
              aria-invalid={showError}
              aria-describedby={showError ? `${downId}-error` : undefined}
              className={`min-w-0 flex-1 ${INPUT} ${showError ? BAD : OK}`}
            />
            <select
              aria-label="Downtime unit"
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value as DowntimeUnit);
                if (downInput.trim()) markCalculated();
              }}
              className={`sm:w-36 ${INPUT} ${OK}`}
            >
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
            </select>
            <select
              aria-label="Measured over"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value as PeriodId);
                if (downInput.trim()) markCalculated();
              }}
              className={`sm:w-40 ${INPUT} ${OK}`}
            >
              {PERIOD_ORDER.map((id) => (
                <option key={id} value={id}>
                  Per {PERIODS[id].short}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {showError && (
        <p id={`${mode === "uptime" ? uptimeId : downId}-error`} role="alert" className="mt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {percent !== null && (
        <div className="mt-6" aria-live="polite">
          {mode === "downtime" && downOk && (
            <p className="font-display text-xl font-medium tracking-tight text-ink sm:text-2xl">
              {formatUptime(percent)} uptime
            </p>
          )}
          {mode === "uptime" && (
            <p className="text-sm font-medium text-ink">Allowed downtime at {formatUptime(percent)}</p>
          )}
          {mode === "downtime" && downOk && (
            <p className="mt-1 text-sm text-muted">
              {downInput.trim()} {unit} of downtime in one {PERIODS[period].short} is {formatUptime(percent)} uptime.
            </p>
          )}
          <dl className="mt-3 divide-y divide-rule border border-rule">
            {PERIOD_ORDER.map((id) => {
              const seconds =
                mode === "uptime" && uptimeOk
                  ? downtimeSeconds(uptimeParse.value, id)
                  : downOk
                    ? downtimeSeconds(downParse.value.uptime, id)
                    : 0;
              return (
                <div key={id} className="flex items-baseline justify-between gap-4 px-3 py-2.5 sm:px-4">
                  <dt className="text-sm text-muted">{PERIODS[id].label}</dt>
                  <dd className="font-display text-sm font-medium tabular-nums text-ink sm:text-base">{formatDuration(seconds)}</dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-muted">{PERIOD_NOTE}</p>
        </div>
      )}

      <aside aria-label="Monitor your site" className="mt-5 border border-l-[3px] border-rule border-l-accent bg-accent-soft px-4 py-3.5 sm:px-5">
        <p className="text-sm font-semibold text-ink sm:text-base">Know your real uptime</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {signedIn
            ? byCadence(
                "Add a site on your dashboard and we check it every minute, then email you when it goes down, and again when it's back.",
                "Add a site on your dashboard and we check it once a day, then email you when a check finds it down, and again when it's back.",
              )
            : ctaBody}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <TrackLink
            href={signedIn ? toolDashboardHref("uptime") : trialSignupHref(null, "uptime")}
            source="tool-uptime"
            onClick={() => rememberToolFrom("uptime")}
            className="inline-flex min-h-10 w-full items-center justify-center bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
          >
            {signedIn ? "Go to my dashboard" : "Start 30-day free trial"}
          </TrackLink>
          {!signedIn && (
            <Link href="/pricing" className="inline-flex min-h-9 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
              See pricing
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
