import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_BULK,
  bulkCta,
  bulkSignupHref,
  csvCell,
  domainPct,
  listError,
  normalizeHost,
  parseDomainList,
  planForSites,
  rowStatus,
  sortRows,
  sslPct,
  toCsv,
  type BulkData,
  type BulkRow,
} from "../src/lib/tools/bulk";
import { MemoryRateLimiter } from "../src/lib/memory-rate-limit";

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
function data(host: string, sslDays: number | null, regDays: number | null, extra: Partial<BulkData["ssl"]> = {}): BulkData {
  return {
    host,
    domain: host,
    checkedAt: new Date().toISOString(),
    ssl: {
      ok: sslDays !== null,
      issuer: "Let's Encrypt",
      validFrom: sslDays === null ? null : iso(sslDays - 90),
      expiresAt: sslDays === null ? null : iso(sslDays),
      daysLeft: sslDays,
      trusted: true,
      trustError: null,
      error: sslDays === null ? "Couldn't connect." : null,
      ...extra,
    },
    reg: {
      ok: regDays !== null,
      expiresAt: regDays === null ? null : iso(regDays),
      daysLeft: regDays,
      registrar: "Example Registrar",
      error: regDays === null ? "No date." : null,
    },
  };
}
const done = (d: BulkData): BulkRow => ({ host: d.host, state: "done", data: d });

test("normalizeHost keeps the hostname and drops scheme, path, port, credentials and case", () => {
  assert.equal(normalizeHost("https://Shop.Example.com/path?x=1#y"), "shop.example.com");
  assert.equal(normalizeHost("http://user:pw@example.co.uk:8443/"), "example.co.uk");
  assert.equal(normalizeHost("www.example.com."), "www.example.com");
  assert.equal(normalizeHost("bücher.de"), "xn--bcher-kva.de");
  for (const bad of ["localhost", "127.0.0.1", "not a domain", "example", "javascript:alert(1)", ""]) {
    assert.equal(normalizeHost(bad), null, bad);
  }
});

test("parseDomainList splits on lines, commas, semicolons and spaces, dedupes and keeps order", () => {
  const p = parseDomainList("b.com\nhttps://a.com/x, b.com;c.org  A.COM\n\n");
  assert.deepEqual(p.hosts, ["b.com", "a.com", "c.org"]);
  assert.deepEqual(p.invalid, []);
  assert.equal(listError(p), null);
});

test("listError: invalid entries and too many domains are red errors", () => {
  assert.match(String(listError(parseDomainList("example.com\nlocalhost"))), /"localhost"/);
  assert.match(String(listError(parseDomainList(""))), /at least one domain/);
  const many = Array.from({ length: MAX_BULK + 3 }, (_, i) => `site${i}.com`).join("\n");
  const p = parseDomainList(many);
  assert.equal(p.hosts.length, MAX_BULK);
  assert.ok(p.tooMany);
  assert.match(String(listError(p)), new RegExp(`up to ${MAX_BULK}.*you entered ${MAX_BULK + 3}`));
});

test("planForSites and the signup link pick the plan that fits the list", () => {
  assert.equal(planForSites(1), "starter");
  assert.equal(planForSites(10), "starter");
  assert.equal(planForSites(11), "pro");
  assert.equal(planForSites(20), "pro");
  assert.equal(planForSites(31), "business");
  assert.equal(bulkSignupHref(4, "a.com"), "/signup?plan=starter&site=a.com&from=bulk");
  assert.equal(bulkSignupHref(15, "https://b.com/x"), "/signup?plan=pro&site=b.com&from=bulk");
  assert.equal(bulkSignupHref(15, "not a host"), "/signup?plan=pro&from=bulk");
});

test("percent remaining: certificate lifetime for SSL, one-year term for domains", () => {
  assert.equal(sslPct({ validFrom: iso(-45), expiresAt: iso(45), daysLeft: 45 }), 50);
  assert.equal(sslPct({ validFrom: null, expiresAt: null, daysLeft: 10 }), 100);
  assert.equal(sslPct({ validFrom: iso(-1), expiresAt: iso(-1), daysLeft: -1 }), 0);
  assert.equal(domainPct(365), 100);
  assert.equal(domainPct(900), 100);
  assert.equal(domainPct(73), 20);
  assert.equal(domainPct(null), null);
});

test("rowStatus uses the more urgent date and flags untrusted certificates", () => {
  assert.equal(rowStatus(data("a.com", 80, 300)).tone, "ok");
  assert.equal(rowStatus(data("a.com", 20, 300)).label, "Renew soon");
  assert.equal(rowStatus(data("a.com", 80, 5)).label, "Renew now");
  assert.equal(rowStatus(data("a.com", 80, 5)).hue, 0);
  assert.equal(rowStatus(data("a.com", -2, 300)).label, "Expired");
  assert.equal(rowStatus(data("a.com", 60, 300, { trusted: false, trustError: "Self-signed." })).label, "SSL not trusted");
  assert.equal(rowStatus(data("a.com", null, null)).tone, "unknown");
  assert.equal(rowStatus(data("a.com", null, 200)).tone, "ok");
});

test("sortRows: soonest expiry first, undated and pending rows last in typed order", () => {
  const rows: BulkRow[] = [
    done(data("a.com", 80, 300)),
    { host: "p.com", state: "pending" },
    done(data("b.com", 12, 300)),
    { host: "e.com", state: "error", error: "x" },
    done(data("c.com", 50, 3)),
  ];
  assert.deepEqual(sortRows(rows, "soonest").map((r) => r.host), ["c.com", "b.com", "a.com", "p.com", "e.com"]);
  assert.deepEqual(sortRows(rows, "entered").map((r) => r.host), rows.map((r) => r.host));
});

test("CSV: header, one line per finished row, quoted cells and formula injection neutralised", () => {
  assert.equal(csvCell('He said "hi"'), '"He said ""hi"""');
  assert.equal(csvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
  assert.equal(csvCell(null), '""');
  const csv = toCsv([done(data("a.com", 30, 200)), { host: "p.com", state: "pending" }, { host: "e.com", state: "error", error: "Nope" }]);
  const lines = csv.trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^"domain","ssl_days_left"/);
  assert.match(lines[1], /^"a\.com","30","\d{4}-\d{2}-\d{2}","Let's Encrypt","yes","200"/);
  assert.match(lines[2], /"e\.com".*"Couldn't check","Nope"/);
});

test("bulkCta: wording from the results, plan sized to the list, honest cadence", () => {
  const calm = bulkCta([done(data("a.com", 80, 300)), done(data("b.com", 70, 200))], true)!;
  assert.equal(calm.tone, "calm");
  assert.equal(calm.count, 2);
  assert.equal(calm.plan, "starter");
  assert.match(calm.body, /every minute/);
  assert.match(calm.body, /30, 7 and 1 day/);
  assert.match(calm.fine, /30 days free/);
  assert.match(bulkCta([done(data("a.com", 80, 300))], false)!.body, /once a day/);
  const red = bulkCta([done(data("a.com", 3, 300)), done(data("b.com", 20, 300)), { host: "x.com", state: "error", error: "x" }], true)!;
  assert.equal(red.tone, "red");
  assert.equal(red.count, 2, "only rows with results are offered for monitoring");
  assert.match(red.title, /1 site of 2 needs attention/);
  const big = bulkCta(Array.from({ length: 15 }, (_, i) => done(data(`s${i}.com`, 80, 300))), true)!;
  assert.equal(big.plan, "pro");
  assert.match(big.fine, /Pro covers up to 30 sites for \$12\/mo/);
  assert.equal(bulkCta([{ host: "p.com", state: "pending" }], true), null);
});

test("bulk rate limit: 40 domains a minute per IP, its own bucket", () => {
  const l = new MemoryRateLimiter();
  const rules = [{ key: "tools-bulk:min:1.2.3.4", limit: 40, windowMs: 60_000 }];
  for (let i = 0; i < 40; i++) assert.ok(l.hit(rules, 1000).ok);
  assert.equal(l.hit(rules, 1000).ok, false);
  assert.ok(l.hit([{ key: "tools:min:1.2.3.4", limit: 10, windowMs: 60_000 }], 1000).ok, "single tools are not affected");
});
