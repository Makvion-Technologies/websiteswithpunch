/** Run with `npm test`. Free-tier hardening: tool limiter, email budget, capacity guard, compaction. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryRateLimiter } from "../src/lib/memory-rate-limit";
import { allowEmail, budgetKey, emailLimits, emailPriority, limitFor } from "../src/lib/email/budget";
import {
  fitToWorker, nextInterval, peakBatches, tierFor, WORKER_GUARD_BATCHES, type TieredSite,
} from "../src/lib/monitor/schedule";
import { compactBefore, planCompaction, retentionCutoff, type HistoryRow } from "../src/lib/monitor/compact";

test("memory limiter: per-key windows, retry-after, reset and bounded size", () => {
  const l = new MemoryRateLimiter(3);
  const t0 = 1_000_000;
  const rules = [{ key: "min:a", limit: 2, windowMs: 60_000 }];
  assert.equal(l.hit(rules, t0).ok, true);
  assert.equal(l.hit(rules, t0 + 1).ok, true);
  const third = l.hit(rules, t0 + 2);
  assert.equal(third.ok, false);
  if (!third.ok) assert.equal(third.retryAfterSec, 60);
  assert.equal(l.hit(rules, t0 + 60_001).ok, true, "window resets");
  for (const k of ["b", "c", "d", "e"]) l.hit([{ key: k, limit: 1, windowMs: 60_000 }], t0 + 60_002);
  assert.ok(l.size <= 3);
});

test("memory limiter: any rule over its limit blocks; other keys unaffected", () => {
  const l = new MemoryRateLimiter();
  const now = 5_000;
  for (let i = 0; i < 3; i++) l.hit([{ key: "ip:1", limit: 10, windowMs: 1000 }, { key: "all", limit: 3, windowMs: 1000 }], now);
  const r = l.hit([{ key: "ip:2", limit: 10, windowMs: 1000 }, { key: "all", limit: 3, windowMs: 1000 }], now);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.key, "all");
  assert.equal(l.hit([{ key: "ip:3", limit: 10, windowMs: 1000 }], now).ok, true);
});

test("email budget: priorities and limits under Resend's free plan", () => {
  assert.equal(emailPriority("verify"), "critical");
  assert.equal(emailPriority("password-reset"), "critical");
  assert.equal(emailPriority("alert:down"), "critical");
  assert.equal(emailPriority("alert:hb-down"), "critical");
  assert.equal(emailPriority("alert:recovered"), "normal");
  assert.equal(emailPriority("alert:ssl"), "normal");
  assert.equal(emailPriority("report"), "normal");
  assert.equal(emailPriority("contact"), "normal");
  const lim = emailLimits({});
  assert.deepEqual(lim, { normal: 80, hard: 95 });
  assert.ok(lim.normal * 31 <= 3000, "monthly cap respected");
  assert.equal(allowEmail(79, "normal", lim), true);
  assert.equal(allowEmail(80, "normal", lim), false);
  assert.equal(allowEmail(80, "critical", lim), true);
  assert.equal(allowEmail(94, "critical", lim), true);
  assert.equal(allowEmail(95, "critical", lim), false);
  assert.equal(limitFor("critical", lim), 95);
  // Overrides are clamped below Resend's 100 and normal never above hard.
  assert.deepEqual(emailLimits({ EMAIL_DAILY_HARD_CAP: "500", EMAIL_DAILY_BUDGET: "200" }), { normal: 99, hard: 99 });
  assert.deepEqual(emailLimits({ EMAIL_DAILY_BUDGET: "50" }), { normal: 50, hard: 95 });
  assert.equal(budgetKey(new Date("2026-12-05T23:59:00Z")), "email:budget:2026-12-05");
});

const sites = (n: number, e: number, tier: TieredSite["tier"], p = "s"): TieredSite[] =>
  Array.from({ length: n }, (_, k) => ({ i: `${p}${k}x${e}`, e, tier }));

test("capacity guard: small lists are untouched", () => {
  const list = [...sites(100, 1, 0), ...sites(300, 5, 2, "f")];
  const fit = fitToWorker(list);
  assert.equal(fit.stretched, false);
  assert.deepEqual(fit.sites.map((s) => s.e), list.map((s) => s.e));
  assert.ok(fit.peak <= WORKER_GUARD_BATCHES);
});

test("capacity guard: stretches original Free first, keeps paid at 1 minute when possible", () => {
  const list = [...sites(400, 1, 0), ...sites(2000, 5, 2, "f")];
  assert.ok(peakBatches(list) > WORKER_GUARD_BATCHES);
  const fit = fitToWorker(list);
  assert.equal(fit.stretched, true);
  assert.ok(fit.peak <= WORKER_GUARD_BATCHES);
  assert.ok(fit.sites.filter((s) => s.tier === 0).every((s) => s.e === 1), "paid sites keep 1-minute checks");
  assert.ok(fit.sites.filter((s) => s.tier === 2).every((s) => s.e > 5), "free sites slowed");
});

test("capacity guard: paid sites slow down only when they alone overflow", () => {
  const list = sites(700, 1, 0);
  const fit = fitToWorker(list);
  assert.ok(fit.peak <= WORKER_GUARD_BATCHES);
  assert.ok(fit.sites.every((s) => s.e === 2));
});

test("capacity guard helpers", () => {
  assert.equal(nextInterval(1), 2);
  assert.equal(nextInterval(5), 6);
  assert.equal(nextInterval(30), 60);
  assert.equal(nextInterval(60), 60);
  assert.equal(tierFor("free", 0), 2);
  assert.equal(tierFor("starter", 0), 0);
  assert.equal(tierFor("business", 99), 0);
  assert.equal(tierFor("business", 100), 1);
  // 600 one-minute sites need 30 batches every minute.
  assert.equal(peakBatches(sites(600, 1, 0)), 30);
});

const H = 3_600_000;
const day0 = Date.parse("2026-11-01T00:00:00Z");
let seq = 0;
const row = (h: number, status = "up", o: Partial<HistoryRow> = {}): HistoryRow => ({
  id: `r${String(seq++).padStart(4, "0")}`, siteId: "s1", status, statusCode: status === "up" ? 200 : 503,
  latencyMs: status === "up" ? 100 : null, error: null, checkedAt: new Date(day0 + h * H), samples: 60, failures: status === "up" ? 0 : 60, ...o,
});

test("compaction: one row per up-run per day, outages untouched", () => {
  const rows = [
    row(0), row(1, "up", { latencyMs: 200, failures: 2 }), row(2),
    row(3, "down"), row(3.5, "down"),
    row(4, "up", { samples: 1, failures: 0 }), row(5), row(6),
    row(24), row(25),
  ];
  const out = planCompaction(rows);
  assert.equal(out.length, 3);
  const [a, b, c] = out;
  assert.equal(a.samples, 180);
  assert.equal(a.failures, 2);
  assert.equal(a.latencyMs, 133);
  assert.equal(a.checkedAt.getTime(), day0);
  assert.equal(a.error, "2 of 180 checks failed");
  // The first healthy check after the outage keeps its time (incident end stays exact).
  assert.equal(b.checkedAt.getTime(), day0 + 4 * H);
  assert.equal(b.samples, 121);
  assert.equal(b.replaces.length, 3);
  assert.equal(c.checkedAt.getTime(), day0 + 24 * H);
  // Uptime weighted by samples is unchanged.
  const pct = (rs: { status: string; samples: number | null }[]) => {
    const t = rs.reduce((n, r) => n + (r.samples ?? 1), 0);
    return rs.reduce((n, r) => n + (r.status === "up" ? (r.samples ?? 1) : 0), 0) / t;
  };
  const replaced = new Set(out.flatMap((o) => o.replaces));
  const after = [...rows.filter((r) => !replaced.has(r.id)), ...out];
  assert.equal(pct(after), pct(rows));
  assert.equal(after.filter((r) => r.status !== "up").length, 2);
});

test("compaction: single rows are left alone; windows are day-aligned", () => {
  assert.deepEqual(planCompaction([row(0), row(1, "down"), row(2)]), []);
  const now = Date.parse("2026-12-05T08:00:00Z");
  assert.equal(compactBefore(now).toISOString(), "2026-11-28T00:00:00.000Z");
  assert.equal(retentionCutoff(now).toISOString(), "2026-09-05T08:00:00.000Z");
});
