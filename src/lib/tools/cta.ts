import { FAST_CHECKS } from "@/lib/monitor/config";
import { THRESHOLDS } from "@/lib/alerts/plan";
import type { ToolKind } from "@/components/tools/ToolResult";
import { asVerdict } from "@/lib/tools/diagnosis";

/**
 * The offer under a tool result, written from the result itself. Pure, so the wording is unit
 * tested. Claims stay inside what the product does: email reminders at THRESHOLDS days before an
 * SSL / domain expiry, and down / recovered emails from the daily check (or the minute checks when
 * NEXT_PUBLIC_FAST_CHECKS is on).
 */
export type CtaTone = "calm" | "amber" | "red";
export type ResultCta = { tone: CtaTone; title: string; body: string };

type Data = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === "string" && v ? v : null);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "12 Mar 2027", in UTC so the date matches the certificate / registry and never shifts by time zone. */
export function shortDate(iso: unknown): string | null {
  const s = str(iso);
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "30, 7 and 1 day" from the real reminder schedule. */
const SCHEDULE = `${THRESHOLDS.slice(0, -1).join(", ")} and ${THRESHOLDS[THRESHOLDS.length - 1]} day`;
const plural = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
/** Within the first reminder window: the 30-day email goes out on the next check, then the rest follow. */
const SOON = THRESHOLDS[0];
const URGENT_RED = THRESHOLDS[1];
const LAST = THRESHOLDS[2];

function expiryTone(days: number): CtaTone {
  return days <= URGENT_RED ? "red" : days <= SOON ? "amber" : "calm";
}

export function resultCta(kind: ToolKind, d: Data, fast: boolean = FAST_CHECKS): ResultCta | null {
  const host = str(d.host) ?? "";
  const days = num(d.daysLeft);

  if (kind === "ssl") {
    if (!d.ok || days === null) return null;
    if (days < 0) {
      return {
        tone: "red",
        title: `This certificate expired ${plural(-days)} ago.`,
        body: "We email you when a certificate expires or turns invalid, and before the next one lapses.",
      };
    }
    if (d.trusted === false) {
      return {
        tone: "red",
        title: "Browsers won't trust this certificate.",
        body: "We email you when a certificate is invalid or expired, so you hear before your visitors do.",
      };
    }
    const left = days === 0 ? "This certificate expires today." : `This certificate expires in ${plural(days)}.`;
    if (days <= SOON) {
      return {
        tone: expiryTone(days),
        title: left,
        body: `We email you on our next check, then again ${days > URGENT_RED ? `at ${URGENT_RED} and ${LAST} day` : `at ${LAST} day`} before it expires.`,
      };
    }
    return {
      tone: "calm",
      title: left,
      body: `We email you reminders at ${SCHEDULE} before it expires, so renewal never catches you out.`,
    };
  }

  if (kind === "domain") {
    const domain = str(d.domain) ?? host;
    if (!d.ok || days === null) return null;
    const when = shortDate(d.expiresAt);
    if (days < 0) {
      return {
        tone: "red",
        title: `${domain} expired${when ? ` on ${when}` : ""}.`,
        body: "We email you about expired and expiring domains, so a renewal never slips again.",
      };
    }
    const title = when ? `${domain} expires on ${when}.` : `${domain} expires in ${plural(days)}.`;
    if (days <= SOON) {
      return {
        tone: expiryTone(days),
        title,
        body: `We email you on our next check, then again ${days > URGENT_RED ? `at ${URGENT_RED} and ${LAST} day` : `at ${LAST} day`} before it expires.`,
      };
    }
    return { tone: "calm", title, body: `Get email reminders at ${SCHEDULE} before it expires.` };
  }

  // Website down checker
  const name = host || "This site";
  if (d.status === "up" && d.ok) {
    return {
      tone: "calm",
      title: `${name} is up right now.`,
      body: fast
        ? "We check every minute and email you when it goes down, and again when it's back."
        : "We check once a day and email you when it goes down, and again when it's back. Not real-time.",
    };
  }
  const verdict = asVerdict(d.verdict);
  if (verdict?.state === "up") {
    return {
      tone: "calm",
      title: `${name} is up right now.`,
      body: verdict.notes.length
        ? "We email you when it goes down, and again when it's back, and before its SSL certificate or domain expires."
        : fast
          ? "We check every minute and email you when it goes down, and again when it's back."
          : "We check once a day and email you when it goes down, and again when it's back. Not real-time.",
    };
  }
  const unreachable = verdict ? verdict.state === "down" && !d.statusCode : d.status === "error" || !d.ok;
  return {
    tone: "red",
    title: unreachable ? `${name} isn't loading for visitors right now.` : `${name} is down right now.`,
    body: fast
      ? "Get an email when it's back up, and the next time it goes down."
      : "Get an email when it's back up, and the next time it goes down. We check once a day, so alerts aren't real-time.",
  };
}

/**
 * The one-line strip at the very top of a result, so the offer is visible without scrolling.
 * Short and specific to what was checked. The down checker only says "the minute" when the
 * minute checks are live; on the daily check it says "when" so nothing claims more than we do.
 */
export function topCtaText(kind: ToolKind, d: Data, fast: boolean = FAST_CHECKS): string | null {
  const host = str(d.domain) ?? str(d.host);
  if (!host) return null;
  if (kind === "down") return fast ? `Get alerted the minute ${host} goes down` : `Get alerted when ${host} goes down`;
  if (!d.ok || num(d.daysLeft) === null) return null;
  return kind === "ssl"
    ? `Get alerted before ${host}'s SSL certificate expires`
    : `Get alerted before ${host} expires`;
}

/** Top-of-results strip for the bulk checker, worded from how many domains were checked. */
export function bulkTopCtaText(n: number): string | null {
  if (!Number.isFinite(n) || n < 1) return null;
  return n === 1
    ? "Monitor this domain automatically \u2014 get alerted before its SSL or domain expires"
    : `Monitor these ${n} domains automatically \u2014 get alerted before SSL or domains expire`;
}
