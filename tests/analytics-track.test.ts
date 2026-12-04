import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { slug, track, trackOnce } from "../src/lib/analytics/track";

type G = { window?: Record<string, unknown>; sessionStorage?: unknown };
const g = globalThis as unknown as G;
afterEach(() => {
  delete g.window;
  delete g.sessionStorage;
});

test("slug keeps tag values short, lower-case and free of punctuation", () => {
  assert.equal(slug("Tool-SSL"), "tool-ssl");
  assert.equal(slug("a@b.com"), "a-b-com");
  assert.equal(slug("x".repeat(100)).length, 40);
});

test("track is a no-op without a window (SSR)", () => {
  assert.doesNotThrow(() => track("pricing_view"));
});

test("track sets tags, then the event, on a loaded Clarity", () => {
  const calls: unknown[][] = [];
  g.window = { clarity: (...a: unknown[]) => calls.push(a) };
  track("tool_check", { tool: "ssl", surface: "is-down" });
  assert.deepEqual(calls, [["set", "tool", "ssl"], ["set", "surface", "is-down"], ["event", "tool_check"]]);
});

test("before Clarity loads, events queue on a stub that Clarity's own tag replays", () => {
  const w: Record<string, unknown> = {};
  g.window = w;
  track("signup_view", { plan: "starter" });
  track("pricing_view");
  const stub = w.clarity as unknown as { q: IArguments[] | unknown[][] };
  assert.equal(typeof w.clarity, "function");
  assert.deepEqual(stub.q.map((a) => Array.from(a as ArrayLike<unknown>)), [
    ["set", "plan", "starter"],
    ["event", "signup_view"],
    ["event", "pricing_view"],
  ]);
});

test("the stub queue is capped", () => {
  const w: Record<string, unknown> = {};
  g.window = w;
  for (let i = 0; i < 500; i++) track("pricing_view");
  assert.ok((w.clarity as unknown as { q: unknown[] }).q.length <= 100);
});

test("track never throws when Clarity does", () => {
  g.window = { clarity: () => { throw new Error("boom"); } };
  assert.doesNotThrow(() => track("cta_click", { source: "blog" }));
});

test("trackOnce sends a keyed event once per tab session", () => {
  const seen = new Map<string, string>();
  g.sessionStorage = { getItem: (k: string) => seen.get(k) ?? null, setItem: (k: string, v: string) => void seen.set(k, v) };
  const calls: unknown[][] = [];
  g.window = { clarity: (...a: unknown[]) => calls.push(a) };
  trackOnce("return-sub_1", "trial_start", { plan: "starter" });
  trackOnce("return-sub_1", "trial_start", { plan: "starter" });
  assert.equal(calls.filter((c) => c[0] === "event").length, 1);
});
