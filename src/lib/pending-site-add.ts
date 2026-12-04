/**
 * After signup, the site someone checked before creating an account is added for them (POST
 * /api/sites enforces plan limits, duplicate domains, DNS and SSRF rules; nothing is bypassed).
 * This maps the response to what the dashboard does next. Pure, so it is unit tested.
 */
export type AutoAddOutcome = "added" | "exists" | "manual";

export function autoAddOutcome(status: number, code?: unknown): AutoAddOutcome {
  if (status === 201 || status === 200) return "added";
  // Already monitored (or sitting locked in the list): idempotent, nothing more to do.
  if (status === 409 && (code === "DUPLICATE_SITE" || code === "LOCKED_DUPLICATE")) return "exists";
  // Anything else (limit reached, unknown domain, rate limit): open the Add site form prefilled.
  return "manual";
}
