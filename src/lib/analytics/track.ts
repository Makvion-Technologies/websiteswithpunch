/**
 * Funnel events for Microsoft Clarity (free, already installed). Safe everywhere: a no-op on the
 * server, and before Clarity has loaded it installs the same tiny queue stub Clarity's own snippet
 * uses, so early events (pricing_view, signup_view) are replayed once the tag arrives. In dev and
 * previews, where Clarity never loads, the queue is capped so nothing grows.
 *
 * No personal data: tag values are short slugs only. Never pass emails, domains or names.
 */
export type FunnelEvent =
  | "tool_check" // a free checker produced a result (tags: tool=ssl|domain|down|uptime|bulk, surface=tool|is-down)
  | "cta_click" // a signup / trial button was clicked (tag: source=tool-ssl|tool-domain|tool-down|tool-uptime|tool-bulk|is-down|blog|…)
  | "signup_view" // /signup opened
  | "signup_complete" // account created (before email verification)
  | "checkout_start" // verified, sent to the card / checkout page (tag: plan)
  | "trial_start" // back from checkout with the Starter trial confirmed
  | "paid_start" // back from checkout with a paid plan confirmed (no trial)
  | "site_autoadd" // the site checked before signup was added to the dashboard
  | "pricing_view"; // /pricing opened

export type Tags = Record<string, string>;
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

const MAX_QUEUE = 100;
const SLUG = /[^a-z0-9_-]/g;

/** Lower-case slug, at most 40 chars: keeps tags tidy and makes it hard to leak anything personal. */
export function slug(v: string): string {
  return v.toLowerCase().replace(SLUG, "-").slice(0, 40);
}

function clarity(): ClarityFn | null {
  if (typeof window === "undefined") return null;
  if (typeof window.clarity !== "function") {
    const stub: ClarityFn = function (...args: unknown[]) {
      const q = (stub.q = stub.q || []);
      if (q.length < MAX_QUEUE) q.push(args);
    };
    window.clarity = stub;
  }
  return window.clarity;
}

/** Record a funnel event, with optional session tags set first. Never throws. */
export function track(event: FunnelEvent, tags?: Tags): void {
  try {
    const c = clarity();
    if (!c) return;
    if (tags) for (const [k, v] of Object.entries(tags)) c("set", slug(k), slug(v));
    c("event", event);
  } catch {
    // analytics must never break the page
  }
}

/** Like track, but at most once per browser tab session for a key (e.g. one trial_start per subscription). */
export function trackOnce(key: string, event: FunnelEvent, tags?: Tags): void {
  try {
    const k = `wwp:evt:${slug(key)}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
  } catch {
    // storage blocked: fall through and send
  }
  track(event, tags);
}
