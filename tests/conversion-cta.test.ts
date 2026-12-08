import assert from "node:assert/strict";
import { test } from "node:test";
import { resultCta, shortDate } from "../src/lib/tools/cta";
import { autoAddOutcome } from "../src/lib/pending-site-add";

const ssl = (daysLeft: number, extra: Record<string, unknown> = {}) => ({ ok: true, host: "example.com", daysLeft, trusted: true, ...extra });

test("shortDate is a fixed UTC format", () => {
  assert.equal(shortDate("2027-03-12T23:59:59.000Z"), "12 Mar 2027");
  assert.equal(shortDate("not a date"), null);
  assert.equal(shortDate(null), null);
});

test("ssl: far out is calm and names the real reminder schedule", () => {
  const c = resultCta("ssl", ssl(142), false)!;
  assert.equal(c.tone, "calm");
  assert.equal(c.title, "This certificate expires in 142 days.");
  assert.match(c.body, /30, 7 and 1 day before it expires/);
});

test("ssl: inside 30 days is amber, inside 7 is red, expired and untrusted are red", () => {
  const near = resultCta("ssl", ssl(23), false)!;
  assert.equal(near.tone, "amber");
  assert.equal(near.title, "This certificate expires in 23 days.");
  assert.match(near.body, /next check, then again at 7 and 1 day before/);
  assert.equal(resultCta("ssl", ssl(7), false)!.tone, "red");
  assert.match(resultCta("ssl", ssl(3), false)!.body, /next check, then again at 1 day before/);
  assert.match(resultCta("ssl", ssl(1), false)!.title, /expires in 1 day\./);
  assert.match(resultCta("ssl", ssl(0), false)!.title, /expires today/);
  assert.equal(resultCta("ssl", ssl(-4), false)!.tone, "red");
  assert.match(resultCta("ssl", ssl(-4), false)!.title, /expired 4 days ago/);
  assert.equal(resultCta("ssl", ssl(200, { trusted: false }), false)!.title, "Browsers won't trust this certificate.");
  assert.match(resultCta("ssl", ssl(-4, { trusted: false }), false)!.title, /expired 4 days ago/);
});

test("ssl / domain: no CTA copy when the check itself failed", () => {
  assert.equal(resultCta("ssl", { ok: false, host: "x.com", daysLeft: null }, false), null);
  assert.equal(resultCta("domain", { ok: false, host: "x.com", daysLeft: null }, false), null);
});

test("domain: shows the expiry date and the 30, 7, 1 schedule", () => {
  const c = resultCta("domain", { ok: true, host: "example.com", domain: "example.com", daysLeft: 400, expiresAt: "2027-03-12T00:00:00Z" }, false)!;
  assert.equal(c.tone, "calm");
  assert.equal(c.title, "example.com expires on 12 Mar 2027.");
  assert.equal(c.body, "Get email reminders at 30, 7 and 1 day before it expires.");
});

test("domain: urgent and expired variants", () => {
  const base = { ok: true, domain: "example.com", expiresAt: "2026-12-20T00:00:00Z" };
  assert.equal(resultCta("domain", { ...base, daysLeft: 16 }, false)!.tone, "amber");
  assert.equal(resultCta("domain", { ...base, daysLeft: 5 }, false)!.tone, "red");
  const gone = resultCta("domain", { ...base, daysLeft: -2 }, false)!;
  assert.equal(gone.tone, "red");
  assert.equal(gone.title, "example.com expired on 20 Dec 2026.");
});

test("down checker: honest cadence wording, never 'instant'", () => {
  const up = { ok: true, host: "example.com", status: "up" };
  const daily = resultCta("down", up, false)!;
  assert.equal(daily.tone, "calm");
  assert.equal(daily.title, "example.com is up right now.");
  assert.match(daily.body, /once a day/);
  assert.match(daily.body, /Not real-time/);
  assert.match(resultCta("down", up, true)!.body, /every minute/);
  for (const c of [daily, resultCta("down", up, true)!, resultCta("down", { ok: true, host: "a.com", status: "down" }, false)!]) {
    assert.doesNotMatch(`${c.title} ${c.body}`, /instant/i);
  }
});

test("down checker: down is red; a site that fails to load says so", () => {
  const down = resultCta("down", { ok: true, host: "example.com", status: "down" }, false)!;
  assert.equal(down.tone, "red");
  assert.equal(down.title, "example.com is down right now.");
  assert.match(down.body, /back up, and the next time it goes down/);
  const err = resultCta("down", { ok: false, host: "example.com", status: "error" }, true)!;
  assert.equal(err.tone, "red");
  assert.equal(err.title, "example.com isn't loading for visitors right now.");
});

test("auto-add outcomes: added, already there, or open the form", () => {
  assert.equal(autoAddOutcome(201), "added");
  assert.equal(autoAddOutcome(409, "DUPLICATE_SITE"), "exists");
  assert.equal(autoAddOutcome(409, "LOCKED_DUPLICATE"), "exists");
  assert.equal(autoAddOutcome(403, "SITE_LIMIT"), "manual");
  assert.equal(autoAddOutcome(400, "DOMAIN_NOT_FOUND"), "manual");
  assert.equal(autoAddOutcome(429), "manual");
  assert.equal(autoAddOutcome(500), "manual");
});
