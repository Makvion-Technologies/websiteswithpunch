/**
 * Where a free-tool visitor should land after signup, checkout or "Add to my dashboard".
 * Maps a short `from` slug to an existing dashboard view — no new pages or tabs.
 */
export const TOOL_FROM = ["ssl", "domain", "down", "bulk", "uptime", "is-down", "compare"] as const;
export type ToolFrom = (typeof TOOL_FROM)[number];

export function parseToolFrom(raw: unknown): ToolFrom | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return (TOOL_FROM as readonly string[]).includes(s) ? (s as ToolFrom) : null;
}

export type LandingSite = { id: string; host: string };

/** Existing dashboard views only. Sites without an id fall back to the overview. */
export function toolLandingPath(from: ToolFrom | null, sites: LandingSite[]): string {
  const first = sites.find((s) => s.id);
  if ((from === "ssl" || from === "domain" || from === "down") && first) {
    return `/dashboard/sites/${first.id}`;
  }
  if (from === "bulk") return "/dashboard/expiry";
  return "/dashboard";
}

export type LandingToastInput = {
  from: ToolFrom | null;
  added: LandingSite[];
  existing: LandingSite[];
  failedHosts: string[];
  reason?: "limit" | "error" | null;
  fast?: boolean;
};

/**
 * One short confirmation after auto-add. `fast` follows NEXT_PUBLIC_FAST_CHECKS
 * (every minute vs once a day).
 */
export function toolLandingToast(input: LandingToastInput): { message: string; kind: "success" | "info" | "error" } {
  const cadence = input.fast ? "every minute" : "once a day";
  const added = input.added;
  const existing = input.existing;
  const failed = input.failedHosts;
  const checkLine =
    input.from === "ssl"
      ? `SSL checks run ${cadence}.`
      : input.from === "domain"
        ? `Domain expiry is checked ${cadence}.`
        : input.from === "down"
          ? `Uptime is checked ${cadence}.`
          : null;

  if (!added.length && !existing.length) {
    const who =
      failed.length === 1
        ? failed[0]
        : failed.length === 2
          ? `${failed[0]} and ${failed[1]}`
          : failed.length > 2
            ? `${failed[0]} and ${failed.length - 1} more`
            : "That site";
    if (input.reason === "limit") {
      return { message: `${who} couldn't be added — your plan is full.`, kind: "info" };
    }
    return { message: `${who} couldn't be added. You can try again from Add site.`, kind: "error" };
  }

  if (!added.length) {
    const who = existing.length === 1 ? existing[0].host : "these sites";
    const head = `You're already monitoring ${who}.`;
    if (failed.length) {
      return {
        message: `${head} ${failed.length} couldn't be added${input.reason === "limit" ? " — your plan may be full" : ""}.`,
        kind: "info",
      };
    }
    return { message: head, kind: "info" };
  }

  const head = added.length === 1 ? `${added[0].host} is now monitored.` : `${added.length} sites are now monitored.`;
  const parts = [head];
  if (input.from === "bulk") parts.push("They're listed by soonest expiry.");
  else if (checkLine) parts.push(checkLine);
  if (existing.length) {
    parts.push(
      existing.length === 1
        ? `${existing[0].host} was already on your dashboard.`
        : `${existing.length} were already on your dashboard.`,
    );
  }
  if (failed.length) {
    parts.push(`${failed.length} couldn't be added${input.reason === "limit" ? " — your plan may be full" : ""}.`);
  }
  return { message: parts.join(" "), kind: failed.length ? "info" : "success" };
}

/** Return / cancel URL Dodo sends the browser back to after checkout. */
export function checkoutReturnUrl(app: string, from: ToolFrom | null, canceled = false): string {
  const q = new URLSearchParams({ checkout: canceled ? "canceled" : "done" });
  if (from) q.set("from", from);
  return `${app.replace(/\/$/, "")}/dashboard?${q.toString()}`;
}
