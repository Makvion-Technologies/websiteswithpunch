/**
 * Who can download file exports (CSV, the expiry calendar .ics feed, and similar).
 *
 * Allowed: any signed-in account on a paid plan, a running trial, or the original Free-for-life
 * plan. Not allowed: guests, and signed-in accounts with no plan (a trial that ended, or a new
 * account that never subscribed).
 */
import { isPaidPlan } from "@/lib/plans";
import type { BulkRow } from "@/lib/tools/bulk";

export type ExportAccount = {
  plan: string | null | undefined;
  dodoStatus?: string | null;
  /** True for accounts that still have the original 1-site Free plan. */
  legacyFree?: boolean | null;
};

export function canDownloadExports(account: ExportAccount | null | undefined): boolean {
  if (!account) return false;
  if (isPaidPlan(account.plan, account.dodoStatus)) return true;
  return account.legacyFree === true;
}

export type ExportDenial = { status: 401 | 403; error: string; code: "SIGN_IN" | "NO_PLAN" };

export function exportDenial(account: ExportAccount | null | undefined, signedIn: boolean): ExportDenial | null {
  if (!signedIn || !account) {
    return { status: 401, error: "Sign in to start a plan and download this.", code: "SIGN_IN" };
  }
  if (canDownloadExports(account)) return null;
  return { status: 403, error: "Downloads are included on a plan. Choose a plan to download.", code: "NO_PLAN" };
}

const MAX_ROWS = 20;

function asRow(v: unknown): BulkRow | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  if (typeof r.host !== "string" || !r.host.trim() || r.host.length > 253) return null;
  const host = r.host.trim();
  if (r.state === "pending") return { host, state: "pending" };
  if (r.state === "error") return { host, state: "error", error: typeof r.error === "string" ? r.error.slice(0, 300) : "The check failed." };
  if (r.state === "done" && r.data && typeof r.data === "object") return { host, state: "done", data: r.data as BulkRow extends { state: "done"; data: infer D } ? D : never };
  return null;
}

/** Accept a bulk-checker results list for the CSV export endpoint. */
export function parseExportRows(body: unknown): BulkRow[] | null {
  const raw = body && typeof body === "object" && Array.isArray((body as { rows?: unknown }).rows) ? (body as { rows: unknown[] }).rows : null;
  if (!raw || raw.length === 0 || raw.length > MAX_ROWS) return null;
  const rows: BulkRow[] = [];
  for (const item of raw) {
    const row = asRow(item);
    if (!row) return null;
    rows.push(row);
  }
  return rows;
}
