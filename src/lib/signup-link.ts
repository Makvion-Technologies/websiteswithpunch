/** Hostname rules for a site carried into signup (?site=): plain host, no scheme or path. */
import { parseToolFrom, type ToolFrom } from "@/lib/tool-from";

const HOST = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function cleanSiteParam(raw: unknown): string | null {
  const v = (Array.isArray(raw) ? raw[0] : raw) as unknown;
  if (typeof v !== "string") return null;
  const host = v.trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#:]/)[0].replace(/\.$/, "");
  return HOST.test(host) ? host : null;
}

function signupQuery(opts: { plan?: string | null; site?: string | null; from?: string | null }) {
  const q = new URLSearchParams();
  if (opts.plan) q.set("plan", opts.plan);
  const host = opts.site ? cleanSiteParam(opts.site) : null;
  if (host) q.set("site", host);
  const from = parseToolFrom(opts.from);
  if (from) q.set("from", from);
  return q;
}

/** Signup link, with the checked site (and optional tool origin) carried along. */
export function signupHref(site?: string | null, from?: string | null) {
  const q = signupQuery({ site, from });
  const qs = q.toString();
  return qs ? `/signup?${qs}` : "/signup";
}

/** Starter (the 30-day trial) signup, with the checked site and optional tool origin carried along. */
export function trialSignupHref(site?: string | null, from?: string | null) {
  return `/signup?${signupQuery({ plan: "starter", site, from }).toString()}`;
}

/** Signed-in "Add to my dashboard" (or Go to dashboard) — pickup reads `from` and the pending site(s). */
export function toolDashboardHref(from: ToolFrom, site?: string | null) {
  const q = new URLSearchParams({ from });
  const host = site ? cleanSiteParam(site) : null;
  if (host) q.set("site", host);
  return `/dashboard?${q.toString()}`;
}
