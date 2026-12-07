import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkoutReturnUrl,
  parseToolFrom,
  toolLandingPath,
  toolLandingToast,
  TOOL_FROM,
} from "../src/lib/tool-from";
import { bulkSignupHref } from "../src/lib/tools/bulk";
import { toolDashboardHref, trialSignupHref, signupHref } from "../src/lib/signup-link";

test("parseToolFrom accepts only known slugs", () => {
  for (const id of TOOL_FROM) assert.equal(parseToolFrom(id), id);
  assert.equal(parseToolFrom("SSL"), "ssl");
  assert.equal(parseToolFrom(["down"]), "down");
  assert.equal(parseToolFrom("ssl-checker"), null);
  assert.equal(parseToolFrom("dashboard"), null);
  assert.equal(parseToolFrom("../evil"), null);
  assert.equal(parseToolFrom(""), null);
  assert.equal(parseToolFrom(undefined), null);
});

test("toolLandingPath uses existing dashboard views", () => {
  const site = { id: "site_abc", host: "example.com" };
  assert.equal(toolLandingPath("ssl", [site]), "/dashboard/sites/site_abc");
  assert.equal(toolLandingPath("domain", [site]), "/dashboard/sites/site_abc");
  assert.equal(toolLandingPath("down", [site]), "/dashboard/sites/site_abc");
  assert.equal(toolLandingPath("bulk", [site, { id: "site_2", host: "b.com" }]), "/dashboard/expiry");
  assert.equal(toolLandingPath("uptime", [site]), "/dashboard");
  assert.equal(toolLandingPath("is-down", [site]), "/dashboard");
  assert.equal(toolLandingPath("compare", [site]), "/dashboard");
  assert.equal(toolLandingPath("ssl", []), "/dashboard");
  assert.equal(toolLandingPath(null, [site]), "/dashboard");
  // Skip a result that has no id (add failed to report it)
  assert.equal(toolLandingPath("ssl", [{ id: "", host: "x.com" }, site]), "/dashboard/sites/site_abc");
});

test("toolLandingToast follows the check cadence and stays short", () => {
  const site = { id: "1", host: "example.com" };
  const fast = toolLandingToast({ from: "ssl", added: [site], existing: [], failedHosts: [], fast: true });
  assert.equal(fast.kind, "success");
  assert.equal(fast.message, "example.com is now monitored. SSL checks run every minute.");

  const daily = toolLandingToast({ from: "ssl", added: [site], existing: [], failedHosts: [], fast: false });
  assert.equal(daily.message, "example.com is now monitored. SSL checks run once a day.");

  assert.equal(
    toolLandingToast({ from: "domain", added: [site], existing: [], failedHosts: [], fast: true }).message,
    "example.com is now monitored. Domain expiry is checked every minute.",
  );
  assert.equal(
    toolLandingToast({ from: "down", added: [site], existing: [], failedHosts: [], fast: true }).message,
    "example.com is now monitored. Uptime is checked every minute.",
  );
  assert.equal(
    toolLandingToast({
      from: "bulk",
      added: [site, { id: "2", host: "b.com" }],
      existing: [],
      failedHosts: [],
      fast: true,
    }).message,
    "2 sites are now monitored. They're listed by soonest expiry.",
  );
  assert.equal(
    toolLandingToast({ from: "uptime", added: [site], existing: [], failedHosts: [], fast: true }).message,
    "example.com is now monitored.",
  );
  assert.equal(
    toolLandingToast({ from: "ssl", added: [], existing: [site], failedHosts: [] }).message,
    "You're already monitoring example.com.",
  );
  assert.equal(
    toolLandingToast({ from: "ssl", added: [], existing: [], failedHosts: ["example.com"], reason: "limit" }).message,
    "example.com couldn't be added — your plan is full.",
  );
  assert.equal(
    toolLandingToast({
      from: "bulk",
      added: [site],
      existing: [],
      failedHosts: ["b.com", "c.com"],
      reason: "limit",
      fast: true,
    }).message,
    "example.com is now monitored. They're listed by soonest expiry. 2 couldn't be added — your plan may be full.",
  );
  const err = toolLandingToast({ from: "down", added: [], existing: [], failedHosts: ["down.example"], reason: "error" });
  assert.equal(err.kind, "error");
  assert.equal(err.message, "down.example couldn't be added. You can try again from Add site.");
});

test("signup and dashboard hrefs carry from= alongside the site", () => {
  assert.equal(trialSignupHref("Example.com"), "/signup?plan=starter&site=example.com");
  assert.equal(trialSignupHref("Example.com", "ssl"), "/signup?plan=starter&site=example.com&from=ssl");
  assert.equal(trialSignupHref(null, "uptime"), "/signup?plan=starter&from=uptime");
  assert.equal(trialSignupHref("bad host", "ssl"), "/signup?plan=starter&from=ssl");
  assert.equal(signupHref("example.com", "compare"), "/signup?site=example.com&from=compare");
  assert.equal(toolDashboardHref("ssl", "example.com"), "/dashboard?from=ssl&site=example.com");
  assert.equal(toolDashboardHref("bulk"), "/dashboard?from=bulk");
  assert.equal(toolDashboardHref("down", "https://Status.Example.com/path"), "/dashboard?from=down&site=status.example.com");
});

test("bulkSignupHref always sets from=bulk", () => {
  assert.equal(bulkSignupHref(4, "a.com"), "/signup?plan=starter&site=a.com&from=bulk");
  assert.equal(bulkSignupHref(15, "https://b.com/x"), "/signup?plan=pro&site=b.com&from=bulk");
  assert.equal(bulkSignupHref(15, "not a host"), "/signup?plan=pro&from=bulk");
});

test("checkout return URLs append a safe from= and never an open redirect", () => {
  assert.equal(checkoutReturnUrl("https://app.example", null), "https://app.example/dashboard?checkout=done");
  assert.equal(
    checkoutReturnUrl("https://app.example/", "ssl"),
    "https://app.example/dashboard?checkout=done&from=ssl",
  );
  assert.equal(
    checkoutReturnUrl("https://app.example", "bulk", true),
    "https://app.example/dashboard?checkout=canceled&from=bulk",
  );
});
