import { app, getMeta, setMeta } from "./store";
import type { Budget, Env } from "./types";
import { MIN } from "./types";

/** Hourly summaries are buffered in D1 and sent to the app once per this many minutes (6 h). */
export const FLUSH_MIN = 6 * 60;
/** Pending summaries older than this are dropped (app unreachable for two days). */
const KEEP_PENDING_MIN = 48 * 60;

type Cell = [string, number, number, number | null]; // [siteId, ok, ms, code]

interface Agg {
  n: number;
  f: number;
  ms: number[];
  t: number;
  c: number | null;
}

export interface Row {
  i: string;
  n: number;
  f: number;
  m: number | null;
  t: number;
  c: number | null;
  d: 0 | 1;
}

/**
 * Every hour: summarise the previous hour's checks (one row per site) into D1
 * (meta "out:<shard>:<hour>"). Every 6 hours: send everything buffered for the shard to the app
 * in one request, so Neon wakes up 4 times a day for history instead of 24. Live state is not
 * delayed: confirmed outages and recoveries still go to the app the minute they happen. One call
 * per batch keeps each run tiny (the free plan allows 10 ms of CPU per run).
 */
export async function rollup(
  env: Env,
  budget: Budget,
  minute: number,
  shard: number,
): Promise<{ stored: number; sent: number } | null> {
  const hourStart = Math.floor(minute / 60) * 60;
  const key = `rolled:${shard}`;
  const done = await getMeta(env, key);
  let stored = 0;
  if (!done || Number(done.v) < hourStart) {
    const rows = await summarise(env, shard, hourStart);
    if (rows.length > 0) await setMeta(env, `out:${shard}:${hourStart - 60}`, JSON.stringify(rows), Date.now());
    await setMeta(env, key, String(hourStart), Date.now());
    stored = rows.length;
  }
  const sent = await flush(env, budget, minute, shard);
  if (stored === 0 && sent === null) return null;
  return { stored, sent: sent ?? 0 };
}

/** Send the shard's buffered hours once per 6-hour window (retried until it works). */
async function flush(env: Env, budget: Budget, minute: number, shard: number): Promise<number | null> {
  const windowStart = Math.floor(minute / FLUSH_MIN) * FLUSH_MIN;
  const mark = await getMeta(env, `flushed:${shard}`);
  if (mark && Number(mark.v) >= windowStart) return null;
  const { results } = await env.DB.prepare("SELECT k, v FROM meta WHERE k LIKE ?")
    .bind(`out:${shard}:%`)
    .all<{ k: string; v: string }>();
  const rows: Row[] = [];
  const keys: string[] = [];
  for (const r of results) {
    keys.push(r.k);
    const hour = Number(r.k.split(":")[2]);
    if (!(hour >= minute - KEEP_PENDING_MIN)) continue; // too old: dropped below
    try {
      rows.push(...(JSON.parse(r.v) as Row[]));
    } catch {
      /* corrupt entry: dropped below */
    }
  }
  if (rows.length > 0) {
    const res = await app<{ saved: number }>(env, budget, "/api/monitor/ingest", { rows });
    if (!res) return -1; // try again next minute
  }
  const writes = keys.map((k) => env.DB.prepare("DELETE FROM meta WHERE k = ?").bind(k));
  if (writes.length > 0) await env.DB.batch(writes);
  await setMeta(env, `flushed:${shard}`, String(windowStart), Date.now());
  return rows.length;
}

/** The previous hour's checks of one batch, one row per site. */
async function summarise(env: Env, shard: number, hourStart: number): Promise<Row[]> {
  const from = hourStart - 60;
  const { results } = await env.DB.prepare("SELECT ts, data FROM slots WHERE shard = ? AND ts >= ? AND ts < ?")
    .bind(shard, from, hourStart)
    .all<{ ts: number; data: string }>();
  const by = new Map<string, Agg>();
  for (const r of results) {
    let cells: Cell[] = [];
    try {
      cells = JSON.parse(r.data) as Cell[];
    } catch {
      continue;
    }
    for (const [id, ok, ms, code] of cells) {
      const a = by.get(id) ?? { n: 0, f: 0, ms: [], t: 0, c: null };
      a.n++;
      if (ok) a.ms.push(ms);
      else a.f++;
      if (r.ts >= a.t) {
        a.t = r.ts;
        a.c = code;
      }
      by.set(id, a);
    }
  }

  if (by.size === 0) return [];
  const { results: open } = await env.DB.prepare("SELECT id FROM state WHERE incident = 1").all<{ id: string }>();
  const down = new Set(open.map((o) => o.id));
  return [...by].map(([i, a]) => ({
    i,
    n: Math.min(a.n, 100),
    f: Math.min(a.f, 100),
    m: median(a.ms),
    t: a.t * MIN,
    c: a.c,
    d: down.has(i) ? 1 : 0,
  }));
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
}
