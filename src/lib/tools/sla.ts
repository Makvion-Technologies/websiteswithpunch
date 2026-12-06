/**
 * Uptime / SLA downtime math. A year is 365.25 days and a month is that year divided by 12
 * (30.4375 days, described as 30.44). Periods stay consistent with those calendar averages.
 * Pure functions, so the page and the unit tests share one implementation.
 */

export const YEAR_DAYS = 365.25;
export const MONTH_DAYS = YEAR_DAYS / 12;
export const QUARTER_DAYS = YEAR_DAYS / 4;
/** Shown in the UI; MONTH_DAYS is the exact figure used in the maths (365.25 / 12). */
export const MONTH_DAYS_LABEL = "30.44";

export const PERIODS = {
  day: { days: 1, label: "Per day", short: "day" },
  week: { days: 7, label: "Per week", short: "week" },
  month: { days: MONTH_DAYS, label: "Per month", short: "month" },
  quarter: { days: QUARTER_DAYS, label: "Per quarter", short: "quarter" },
  year: { days: YEAR_DAYS, label: "Per year", short: "year" },
} as const;

export type PeriodId = keyof typeof PERIODS;
export const PERIOD_ORDER = ["day", "week", "month", "quarter", "year"] as const;

export const PRESETS = [99, 99.5, 99.9, 99.95, 99.99, 99.999] as const;

export const PERIOD_NOTE = `A month is ${MONTH_DAYS_LABEL} days and a year is ${YEAR_DAYS} days (calendar averages: a month is a year divided by 12).`;

const SECONDS_PER_DAY = 24 * 60 * 60;

export function secondsIn(period: PeriodId): number {
  return PERIODS[period].days * SECONDS_PER_DAY;
}

export function downtimeSeconds(uptimePercent: number, period: PeriodId): number {
  return secondsIn(period) * (1 - uptimePercent / 100);
}

export function uptimeFromDowntime(downtimeSec: number, period: PeriodId): number {
  const total = secondsIn(period);
  return (1 - downtimeSec / total) * 100;
}

const PCT_RE = /^\d+(\.\d+)?$/;

export type ParseOk<T> = { ok: true; value: T };
export type ParseErr = { ok: false; error: string };
export type ParseResult<T> = ParseOk<T> | ParseErr;

/** Accepts "99.9" or "99.9%". */
export function parseUptimePercent(raw: string): ParseResult<number> {
  const trimmed = raw.trim().replace(/%$/u, "").trim();
  if (!trimmed) return { ok: false, error: "Enter an uptime percentage, for example 99.9." };
  if (!PCT_RE.test(trimmed)) return { ok: false, error: "Enter a number between 0 and 100." };
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    return { ok: false, error: "Enter an uptime percentage between 0 and 100." };
  }
  return { ok: true, value };
}

export type DowntimeUnit = "minutes" | "hours";

export function parseDowntime(
  raw: string,
  unit: DowntimeUnit,
  period: PeriodId,
): ParseResult<{ seconds: number; uptime: number }> {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "Enter how much downtime you had, for example 43." };
  if (!PCT_RE.test(trimmed)) return { ok: false, error: "Enter a number of 0 or more." };
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: "Enter a downtime of 0 or more." };
  }
  const seconds = unit === "hours" ? amount * 3600 : amount * 60;
  const max = secondsIn(period);
  if (seconds > max) {
    return { ok: false, error: `Downtime can't be longer than one ${PERIODS[period].short}.` };
  }
  return { ok: true, value: { seconds, uptime: uptimeFromDowntime(seconds, period) } };
}

/** Human duration: two decimals under 1s, one decimal under 60s, nearest second above that. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds === 0) return "0s";
  if (seconds < 1) {
    const v = Math.round(seconds * 100) / 100;
    if (v === 0) return `${Math.max(1, Math.round(seconds * 1000))}ms`;
    return `${trimZeros(v.toFixed(2))}s`;
  }
  if (seconds < 60) {
    const v = Math.round(seconds * 10) / 10;
    return `${trimZeros(v.toFixed(1))}s`;
  }
  const total = Math.round(seconds);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s || parts.length === 0) parts.push(`${s}s`);
  return parts.join(" ");
}

/** Trim trailing zeros but keep a meaningful percentage, up to 6 decimal places. */
export function formatUptime(percent: number): string {
  if (!Number.isFinite(percent)) return "—";
  if (percent === 0) return "0%";
  if (percent === 100) return "100%";
  return `${trimZeros(percent.toFixed(6))}%`;
}

function trimZeros(s: string): string {
  return s.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

export function ninesLabel(percent: number): string | null {
  if (percent === 99) return "two nines";
  if (percent === 99.9) return "three nines";
  if (percent === 99.99) return "four nines";
  if (percent === 99.999) return "five nines";
  return null;
}

export type SlaRow = {
  percent: number;
  label: string;
  day: string;
  week: string;
  month: string;
  quarter: string;
  year: string;
};

/** Server-rendered reference table, built from the same functions as the live calculator. */
export function referenceRows(presets: readonly number[] = PRESETS): SlaRow[] {
  return presets.map((percent) => {
    const nines = ninesLabel(percent);
    return {
      percent,
      label: nines ? `${formatUptime(percent)} (${nines})` : formatUptime(percent),
      day: formatDuration(downtimeSeconds(percent, "day")),
      week: formatDuration(downtimeSeconds(percent, "week")),
      month: formatDuration(downtimeSeconds(percent, "month")),
      quarter: formatDuration(downtimeSeconds(percent, "quarter")),
      year: formatDuration(downtimeSeconds(percent, "year")),
    };
  });
}
