/**
 * In-memory fixed-window rate limiter for high-volume public endpoints (the free tools).
 *
 * The Postgres limiter in rate-limit.ts is shared by every serverless instance, but each call
 * is a database write, so anonymous tool traffic kept Neon awake (and burning free compute
 * hours) all day. Counters here live in the function instance: with Fluid compute one warm
 * instance serves most traffic, so this still stops a single IP hammering the tools, at zero
 * cost. The CDN cache in front of the tools absorbs repeats of the same domain on top of this.
 * Account, login and billing limits keep using the shared Postgres limiter.
 */
import type { LimitResult, Rule } from "./rate-limit";

type Counter = { count: number; resetAt: number };

export class MemoryRateLimiter {
  private counters = new Map<string, Counter>();

  constructor(private readonly maxKeys = 5000) {}

  /** Same contract as rateLimit(): every rule is counted, the first one over its limit wins. */
  hit(rules: Rule[], now = Date.now()): LimitResult {
    let blocked: LimitResult = { ok: true };
    for (const r of rules) {
      if (!r.key || r.limit <= 0) continue;
      let c = this.counters.get(r.key);
      if (!c || c.resetAt <= now) {
        this.makeRoom(now);
        c = { count: 0, resetAt: now + r.windowMs };
        this.counters.set(r.key, c);
      }
      c.count++;
      if (blocked.ok && c.count > r.limit) {
        blocked = { ok: false, key: r.key, retryAfterSec: Math.max(1, Math.ceil((c.resetAt - now) / 1000)) };
      }
    }
    return blocked;
  }

  get size(): number {
    return this.counters.size;
  }

  /** Bounded memory: drop expired windows first, then the oldest keys. */
  private makeRoom(now: number) {
    if (this.counters.size < this.maxKeys) return;
    for (const [k, c] of this.counters) if (c.resetAt <= now) this.counters.delete(k);
    while (this.counters.size >= this.maxKeys) this.counters.delete(this.counters.keys().next().value as string);
  }
}
