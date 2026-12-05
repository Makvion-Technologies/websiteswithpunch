/**
 * How the Worker's minute budget is shared (pure helpers, no DB).
 *
 * The Worker (workers/monitor) splits the app's site list into fixed batches of CHUNK (20) by
 * position, runs at most MAX_FANOUT (31) non-empty batches a minute, and inside a batch checks
 * the sites where (minute + offset(id)) % e === 0. So a site checked every 3 minutes only saves
 * room if the sites sharing its batch are due in the same minutes. orderForWorker sorts the list
 * by (interval, phase) so slower sites sit together and their batches are empty on off-minutes.
 * The Worker itself is unchanged: it keeps whatever order the app sends. fitToWorker (below)
 * slows intervals down instead of letting checks queue when the list outgrows the free Worker.
 */
import { CHECK_EVERY_MIN, CUSTOM_EXTRA_EVERY_MIN } from "./config";
import { CUSTOM, type PlanId } from "@/lib/plans";

/** Same hash as workers/monitor/src/index.ts offset(). Keep them identical. */
export function workerOffset(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** Sites the Worker can check in one minute (31 batches × 20, with a little headroom). */
export const WORKER_SITES_PER_MINUTE = Number(process.env.WORKER_SITES_PER_MINUTE) || 600;
/** Above this share of the budget, admins are warned. */
export const CAPACITY_WARN = 0.6;
/** Above this share, bigger Custom sizes stop being sold until capacity is added. */
export const CAPACITY_STOP = 0.8;

export type FeedSite = { i: string; u: string; e: number; d: number };

/**
 * Minutes between checks for each of one account's unlocked sites, oldest first. Custom
 * (Business + blocks): the first 100 every minute, the rest every CUSTOM_EXTRA_EVERY_MIN.
 */
export function intervalsForAccount(plan: PlanId, count: number): number[] {
  const base = CHECK_EVERY_MIN[plan];
  return Array.from({ length: count }, (_, idx) =>
    plan === "business" && idx >= CUSTOM.base ? Math.max(base, CUSTOM_EXTRA_EVERY_MIN) : base,
  );
}

/** Sort by interval, then by the minute the Worker will check it, then id (stable). */
export function orderForWorker<T extends { i: string; e: number }>(sites: T[]): T[] {
  const key = (s: T) => [s.e, workerOffset(s.i) % Math.max(1, s.e)] as const;
  return [...sites].sort((a, b) => {
    const [ae, ap] = key(a);
    const [be, bp] = key(b);
    return ae - be || ap - bp || (a.i < b.i ? -1 : a.i > b.i ? 1 : 0);
  });
}

/** Checks per minute on average: Σ 1/e. */
export function capacityUnits(sites: { e: number }[]): number {
  return sites.reduce((n, s) => n + 1 / Math.max(1, s.e), 0);
}

/** Load units a Custom size adds over plain Business (extra sites at the slower interval). */
export function customExtraUnits(blocks: number): number {
  return (Math.max(0, blocks) * CUSTOM.blockSites) / CUSTOM_EXTRA_EVERY_MIN;
}

export type CapacityLevel = "ok" | "warn" | "full";

export function capacityLevel(units: number): CapacityLevel {
  const share = units / WORKER_SITES_PER_MINUTE;
  if (share >= CAPACITY_STOP) return "full";
  if (share >= CAPACITY_WARN) return "warn";
  return "ok";
}

/** Can `addUnits` more load be sold while staying under the stop line? */
export function hasRoomFor(currentUnits: number, addUnits: number): boolean {
  return currentUnits + addUnits <= WORKER_SITES_PER_MINUTE * CAPACITY_STOP;
}

/* ------------------------------------------------------------------------------------------ *
 * Capacity guard for every plan. The Worker runs at most MAX_FANOUT (31) batches of CHUNK (20)
 * sites a minute on the free plan; anything over waits. Before the list goes to the Worker we
 * simulate its 60-minute pattern and, if the busiest minute needs more than WORKER_GUARD_BATCHES,
 * stretch intervals one step at a time, lowest priority first (original Free → Custom extra
 * sites → everyone), until it fits. Nothing fails and nothing is billed: checks just slow down.
 * ------------------------------------------------------------------------------------------ */

/** Must match CHUNK in workers/monitor/wrangler.toml (not changed by the app). */
export const WORKER_CHUNK = Number(process.env.WORKER_CHUNK) || 20;
/** Worker MAX_FANOUT; 3 kept back for the roll-up / flush invocations. */
export const WORKER_MAX_BATCHES = 31;
export const WORKER_GUARD_BATCHES = WORKER_MAX_BATCHES - 3;

/** Intervals that divide 60, so the Worker's pattern repeats every hour (exact simulation). */
export const INTERVAL_LADDER = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60] as const;

export function nextInterval(e: number): number {
  return INTERVAL_LADDER.find((x) => x > e) ?? 60;
}

/** Lower number = higher priority. 0 paid, 1 Custom extra sites, 2 original Free. */
export type Tier = 0 | 1 | 2;
export type TieredSite = { i: string; e: number; tier: Tier };

export function tierFor(plan: PlanId, idx: number): Tier {
  if (plan === "free") return 2;
  if (plan === "business" && idx >= CUSTOM.base) return 1;
  return 0;
}

/** Busiest minute: non-empty batches the Worker would run, over one hour of minutes. */
export function peakBatches(sites: { i: string; e: number }[], chunk = WORKER_CHUNK): number {
  const ordered = orderForWorker(sites);
  const off = ordered.map((s) => workerOffset(s.i));
  let peak = 0;
  for (let m = 0; m < 60; m++) {
    let n = 0;
    for (let b = 0; b * chunk < ordered.length; b++) {
      const end = Math.min(ordered.length, (b + 1) * chunk);
      for (let k = b * chunk; k < end; k++) {
        if ((m + off[k]) % Math.max(1, ordered[k].e) === 0) {
          n++;
          break;
        }
      }
    }
    if (n > peak) peak = n;
  }
  return peak;
}

export type FitResult<T> = { sites: T[]; peak: number; stretched: boolean };

/** Stretch the lowest-priority tier's intervals until the busiest minute fits the Worker. */
export function fitToWorker<T extends TieredSite>(sites: T[], maxBatches = WORKER_GUARD_BATCHES, chunk = WORKER_CHUNK): FitResult<T> {
  let cur = sites.map((s) => ({ ...s }));
  let peak = peakBatches(cur, chunk);
  let stretched = false;
  for (const tier of [2, 1, 0] as Tier[]) {
    while (peak > maxBatches && cur.some((s) => s.tier >= tier && s.e < 60)) {
      cur = cur.map((s) => (s.tier >= tier && s.e < 60 ? { ...s, e: nextInterval(s.e) } : s));
      peak = peakBatches(cur, chunk);
      stretched = true;
    }
  }
  return { sites: cur, peak, stretched };
}
