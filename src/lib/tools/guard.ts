import { NextResponse } from "next/server";
import { clientIp, HOUR, MINUTE, tooMany } from "@/lib/rate-limit";
import { MemoryRateLimiter } from "@/lib/memory-rate-limit";
import { parseToolTarget, SiteUrlError, type ToolTarget } from "./target";

/** Public tools: 10 checks per minute and 100 per day per IP, shared across the three tools. */
const PER_MINUTE = 10;
const PER_DAY = 100;
/** Per instance, all visitors together: a ceiling on outgoing checks if many IPs gang up. */
const ALL_PER_MINUTE = 300;

/**
 * Counted in memory, not in Postgres: anonymous tool traffic must never wake the database
 * (Neon free compute hours). See memory-rate-limit.ts for the trade-off.
 */
const limiter = new MemoryRateLimiter();

type Entry = { at: number; body: unknown };
const cache = new Map<string, Entry>();
const MAX_ENTRIES = 500;

function cached(key: string, ttlMs: number): unknown | undefined {
  const e = cache.get(key);
  if (!e) return undefined;
  if (Date.now() - e.at > ttlMs) {
    cache.delete(key);
    return undefined;
  }
  return e.body;
}

function remember(key: string, body: unknown) {
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), body });
}

/** Per-IP limits for one tool family. The single-domain tools share the default bucket. */
export type ToolLimits = { scope: string; perMinute: number; perDay: number };
const DEFAULT_LIMITS: ToolLimits = { scope: "tools", perMinute: PER_MINUTE, perDay: PER_DAY };

/** Reuse a recent result for `key` (same in-memory cache as the tools), else run `fn` and keep it if `keep` says so. */
export async function remembered<T>(key: string, ttlMs: number, fn: () => Promise<T>, keep: (v: T) => boolean = () => true): Promise<T> {
  const hit = cached(key, ttlMs);
  if (hit !== undefined) return hit as T;
  const v = await fn();
  if (keep(v)) remember(key, v);
  return v;
}

/**
 * Shared handler for /api/tools/*: validate the target, rate-limit per IP, then serve a brief
 * in-memory cache (and let the CDN cache the reply for the same TTL) before running the check.
 */
export async function runTool(
  req: Request,
  tool: string,
  ttlSec: number,
  check: (t: ToolTarget) => Promise<Record<string, unknown>>,
  limits: ToolLimits = DEFAULT_LIMITS,
) {
  const q = new URL(req.url).searchParams.get("q");
  let target: ToolTarget;
  try {
    target = parseToolTarget(q);
  } catch (err) {
    const message = err instanceof SiteUrlError ? err.message : "Enter a valid domain.";
    return NextResponse.json({ error: message, code: "INVALID_DOMAIN" }, { status: 400 });
  }
  const ip = clientIp(req);
  const limited = limiter.hit([
    { key: `${limits.scope}:min:${ip}`, limit: limits.perMinute, windowMs: MINUTE },
    { key: `${limits.scope}:day:${ip}`, limit: limits.perDay, windowMs: 24 * HOUR },
    { key: "tools:all", limit: ALL_PER_MINUTE, windowMs: MINUTE },
  ]);
  if (!limited.ok) {
    return tooMany(limited.retryAfterSec, "You've run a lot of checks. Please wait a moment and try again.");
  }
  const key = `${tool}:${target.host}`;
  const headers = {
    "Cache-Control": `public, max-age=0, s-maxage=${ttlSec}`,
    "X-Robots-Tag": "noindex",
  };
  const hit = cached(key, ttlSec * 1000);
  if (hit) return NextResponse.json(hit, { headers });
  const body = { host: target.host, domain: target.domain, checkedAt: new Date().toISOString(), ...(await check(target)) };
  remember(key, body);
  return NextResponse.json(body, { headers });
}
