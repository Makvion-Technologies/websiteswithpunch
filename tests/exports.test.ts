import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canDownloadExports, exportDenial, parseExportRows } from "../src/lib/exports";
import { toCsv, type BulkRow } from "../src/lib/tools/bulk";

test("canDownloadExports: paid, trial and legacy Free yes; guests and no-plan no", () => {
  assert.equal(canDownloadExports(null), false);
  assert.equal(canDownloadExports({ plan: "free", dodoStatus: null, legacyFree: false }), false, "no plan");
  assert.equal(canDownloadExports({ plan: "starter", dodoStatus: "cancelled", legacyFree: false }), false, "ended subscription");
  assert.equal(canDownloadExports({ plan: "starter", dodoStatus: "expired", legacyFree: false }), false, "expired trial");
  assert.equal(canDownloadExports({ plan: "free", dodoStatus: null, legacyFree: true }), true, "legacy Free");
  assert.equal(canDownloadExports({ plan: "starter", dodoStatus: "active", legacyFree: false }), true, "starter / trial (Dodo reports trial as active)");
  assert.equal(canDownloadExports({ plan: "pro", dodoStatus: "active", legacyFree: false }), true);
  assert.equal(canDownloadExports({ plan: "business", dodoStatus: "past_due", legacyFree: false }), true, "past due still has a plan");
});

test("exportDenial: 401 for guests, 403 for no-plan, nothing when allowed", () => {
  const guest = exportDenial(null, false);
  assert.equal(guest?.status, 401);
  assert.equal(guest?.code, "SIGN_IN");
  const none = exportDenial({ plan: "free", dodoStatus: null, legacyFree: false }, true);
  assert.equal(none?.status, 403);
  assert.equal(none?.code, "NO_PLAN");
  assert.equal(exportDenial({ plan: "free", dodoStatus: null, legacyFree: true }, true), null);
  assert.equal(exportDenial({ plan: "pro", dodoStatus: "active", legacyFree: false }, true), null);
});

test("parseExportRows accepts a bulk result list and rejects junk", () => {
  const rows: BulkRow[] = [
    { host: "a.com", state: "done", data: { host: "a.com", domain: "a.com", checkedAt: "2026-12-07T00:00:00.000Z", ssl: { ok: true, issuer: "X", validFrom: null, expiresAt: null, daysLeft: 10, trusted: true, trustError: null, error: null }, reg: { ok: true, expiresAt: null, daysLeft: 100, registrar: "Y", error: null } } },
    { host: "b.com", state: "error", error: "Nope" },
    { host: "c.com", state: "pending" },
  ];
  assert.deepEqual(parseExportRows({ rows }), rows);
  assert.match(toCsv(parseExportRows({ rows })!), /"a\.com"/);
  assert.equal(parseExportRows(null), null);
  assert.equal(parseExportRows({ rows: [] }), null);
  assert.equal(parseExportRows({ rows: [{ host: "a.com" }] }), null);
  assert.equal(parseExportRows({ rows: Array.from({ length: 21 }, (_, i) => ({ host: `s${i}.com`, state: "pending" })) }), null);
});

test("the CSV and calendar export routes enforce the plan on the server", () => {
  const csv = readFileSync("src/app/api/tools/expiry/csv/route.ts", "utf8");
  assert.match(csv, /exportDenial/);
  assert.match(csv, /legacyFree: true/);
  assert.match(csv, /getSession/);
  const ics = readFileSync("src/app/api/calendar/[key]/route.ts", "utf8");
  assert.match(ics, /exportDenial/);
  assert.match(ics, /legacyFree: true/);
});

test("the bulk checker locks the CSV button for guests and tracks csv_locked", () => {
  const src = readFileSync("src/components/tools/BulkChecker.tsx", "utf8");
  assert.match(src, /source="csv_locked"/);
  assert.match(src, /Paid plans/);
  assert.match(src, /canDownloadExports/);
  assert.match(src, /\/api\/tools\/expiry\/csv/);
  assert.match(src, /bulkSignupHref/);
});
