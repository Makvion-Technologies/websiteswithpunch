import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEARCH_LIMIT, searchSites } from "../src/content/is-down/search";
import { ALIASES } from "../src/content/is-down/aliases";
import { DOWN_SITES } from "../src/content/is-down/sites";
import { checkHostFromQuery, offerCheckHost, previewTypedHost } from "../src/content/is-down/typed-domain";
import { normalizeSiteUrl } from "../src/lib/url";

test("blank queries return no hits", () => {
  assert.deepEqual(searchSites(""), []);
  assert.deepEqual(searchSites("   "), []);
});

test("ranks official names, hosts, and aliases per keystroke", () => {
  assert.equal(searchSites("gpay")[0]?.host, "pay.google.com");
  assert.equal(searchSites("Google Pay")[0]?.host, "pay.google.com");
  assert.equal(searchSites("SBI")[0]?.host, "sbi.co.in");
  assert.ok(searchSites("sbi").some((h) => h.host === "onlinesbi.sbi"));
  assert.equal(searchSites("instagram")[0]?.host, "instagram.com");
  assert.equal(searchSites("ig")[0]?.host, "instagram.com");
  assert.equal(searchSites("amex")[0]?.host, "americanexpress.com");
  assert.equal(searchSites("aadhaar")[0]?.host, "uidai.gov.in");
  assert.equal(searchSites("kite")[0]?.host, "zerodha.com");
  assert.equal(searchSites("comcast")[0]?.host, "xfinity.com");
  assert.equal(searchSites("irctc")[0]?.host, "irctc.co.in");
});

test("short and close names do not steal the intended site", () => {
  assert.equal(searchSites("vi")[0]?.host, "myvi.in");
  assert.equal(searchSites("visa")[0]?.host, "visa.com");
  assert.equal(searchSites("canvas")[0]?.host, "instructure.com");
  assert.equal(searchSites("canva")[0]?.host, "canva.com");
});

test("unknown queries are empty and the result cap is respected", () => {
  assert.deepEqual(searchSites("zzzz-no-such-site"), []);
  assert.ok(searchSites("a").length <= SEARCH_LIMIT);
  assert.equal(searchSites("bank", 3).length, 3);
});

test("every alias host is a listed site", () => {
  const hosts = new Set<string>(DOWN_SITES.map(([host]) => host));
  for (const host of Object.keys(ALIASES)) {
    assert.ok(hosts.has(host), host);
  }
});

test("hub mounts the combobox and leaves the category lists intact", () => {
  const src = readFileSync("src/components/is-down/IsDownIndex.tsx", "utf8");
  assert.ok(src.includes("IsDownSearch"));
  assert.ok(src.includes("CATS.map"));
  assert.ok(src.includes("sitesIn"));
  assert.ok(!src.includes("\"use client\""));
  const search = readFileSync("src/components/is-down/IsDownSearch.tsx", "utf8");
  assert.ok(search.includes("\"use client\""));
  assert.ok(search.includes("role=\"combobox\""));
});


test("previewTypedHost strips scheme, www, path, and lowercases", () => {
  assert.equal(previewTypedHost("https://www.Example.COM/path?x=1#y"), "example.com");
  assert.equal(previewTypedHost("HTTP://WWW.Mysite.com/"), "mysite.com");
  assert.equal(previewTypedHost("www.mysite.com."), "mysite.com");
  assert.equal(previewTypedHost("  blog.mysite.co.uk  "), "blog.mysite.co.uk");
});

test("previewTypedHost rejects incomplete or fake-looking input", () => {
  assert.equal(previewTypedHost("abc"), null);
  assert.equal(previewTypedHost("mysite."), null);
  assert.equal(previewTypedHost("mysite.c"), null);
  assert.equal(previewTypedHost("localhost"), null);
  assert.equal(previewTypedHost("127.0.0.1"), null);
  assert.equal(previewTypedHost(""), null);
});

test("checkHostFromQuery uses tldts via normalizeSiteUrl when provided", () => {
  assert.equal(checkHostFromQuery("https://www.Example.COM/login", normalizeSiteUrl), "example.com");
  assert.equal(checkHostFromQuery("not-a-domain", normalizeSiteUrl), null);
  assert.equal(checkHostFromQuery("foo.notarealtld", normalizeSiteUrl), null);
  assert.equal(checkHostFromQuery("abc", normalizeSiteUrl), null);
  assert.equal(checkHostFromQuery("mysite.com"), "mysite.com");
});

test("offerCheckHost hides Check when the host is already a list hit", () => {
  const hits = searchSites("instagram.com");
  assert.ok(hits.some((h) => h.host === "instagram.com"));
  assert.equal(offerCheckHost("instagram.com", hits), null);
  assert.equal(offerCheckHost("mysite.com", hits), "mysite.com");
  assert.equal(offerCheckHost(null, hits), null);
});

test("zom-style queries still rank listed sites and do not offer a check host", () => {
  const hits = searchSites("zom");
  assert.ok(hits.length > 0);
  assert.ok(hits.some((h) => /zomato/i.test(h.name) || h.host.includes("zomato")));
  assert.equal(offerCheckHost(checkHostFromQuery("zom", normalizeSiteUrl), hits), null);
});

test("hub search offers Check via the website down checker and keeps list links", () => {
  const search = readFileSync("src/components/is-down/IsDownSearch.tsx", "utf8");
  assert.ok(search.includes('role="combobox"'));
  assert.ok(search.includes("/tools/website-down-checker?q="));
  assert.ok(search.includes("/is-down/${"));
  assert.ok(search.includes("Type a full domain like example.com"));
  assert.ok(!search.includes("No sites match"));
  assert.ok(!search.includes("setResult"));
  assert.ok(!search.includes("/api/tools/down"));
});
