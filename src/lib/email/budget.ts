/**
 * Global daily email budget, so Resend's free plan (100 emails a day, 3,000 a month) is never
 * exhausted by routine mail and the emails that matter still go out.
 *
 * - Critical (sign-in codes, password resets, "site is down" alerts) may use the budget up to
 *   EMAIL_DAILY_HARD_CAP (default 95, under Resend's 100).
 * - Everything else (recoveries, SSL/domain expiry, reports, trial, referral, contact copies)
 *   stops at EMAIL_DAILY_BUDGET (default 80), leaving the last slots for critical mail.
 *   80 a day × 31 days = 2,480, under the 3,000 a month cap.
 *
 * One counter row per UTC day in the existing RateLimit table (no schema change). The counter
 * only moves when a slot is granted, and the check runs only when an email is about to be sent
 * (the database is already awake for the alert or sign-in that triggered it).
 */
import { prisma } from "@/lib/prisma";

export type EmailPriority = "critical" | "normal";

const CRITICAL_TAGS = new Set(["verify", "password-reset", "password-changed", "alert:down", "alert:hb-down"]);

export function emailPriority(tag: string): EmailPriority {
  return CRITICAL_TAGS.has(tag) ? "critical" : "normal";
}

const num = (v: string | undefined, dflt: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : dflt;
};

export function emailLimits(env: Record<string, string | undefined> = process.env) {
  const hard = Math.min(num(env.EMAIL_DAILY_HARD_CAP, 95), 99);
  const normal = Math.min(num(env.EMAIL_DAILY_BUDGET, 80), hard);
  return { normal, hard };
}

/** The most emails of this priority that may have been sent today (inclusive) for one more to go. */
export function limitFor(priority: EmailPriority, limits = emailLimits()): number {
  return priority === "critical" ? limits.hard : limits.normal;
}

/** Pure decision used by tests and claimEmailSlot: may one more go out after `sentToday`? */
export function allowEmail(sentToday: number, priority: EmailPriority, limits = emailLimits()): boolean {
  return sentToday < limitFor(priority, limits);
}

export const budgetKey = (now = new Date()) => `email:budget:${now.toISOString().slice(0, 10)}`;

export type BudgetClaim = { ok: true; count: number | null } | { ok: false; limit: number };

/**
 * Atomically take one slot for today if the priority's limit allows it. Fails open (allows the
 * email) when the database is unreachable: a missed count is better than a lost sign-in code.
 */
export async function claimEmailSlot(priority: EmailPriority, now = new Date()): Promise<BudgetClaim> {
  const limit = limitFor(priority);
  const key = budgetKey(now);
  const expires = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  try {
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "RateLimit" ("key", "count", "expiresAt") VALUES (${key}, 1, ${expires})
      ON CONFLICT ("key") DO UPDATE SET "count" = "RateLimit"."count" + 1
      WHERE "RateLimit"."count" < ${limit}
      RETURNING "count"`;
    if (rows.length === 0) return { ok: false, limit };
    return { ok: true, count: Number(rows[0].count) };
  } catch (err) {
    console.error("[email-budget] count failed; allowing email", err);
    return { ok: true, count: null };
  }
}

/** Today's count (admin display). */
export async function emailsSentToday(now = new Date()): Promise<number> {
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key: budgetKey(now) }, select: { count: true } });
    return row?.count ?? 0;
  } catch {
    return 0;
  }
}
