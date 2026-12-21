// The helper registers the .md loader, so it must be imported before anything that reads blog posts.
import "./helpers/seo";
import assert from "node:assert/strict";
import { test } from "node:test";
import sitemap from "../src/app/sitemap";
import { POSTS, getPost } from "../src/content/blog";
import { SITE_URL } from "../src/lib/site-config";

const SLUGS = [
  "how-to-monitor-30-plus-client-websites-without-per-seat-pricing",
  "prevent-client-ssl-and-domain-expiry-outages",
  "uptimerobot-vs-better-stack-vs-websites-with-punch-for-agencies",
];
const urls = sitemap().map((e) => e.url);

test("buyer guides are in the sitemap and keep is-down out", () => {
  for (const s of SLUGS) assert.ok(urls.includes(`${SITE_URL}/blog/${s}`), `${s} missing from sitemap`);
  assert.deepEqual(urls.filter((u) => u.includes("/is-down")), []);
});

test("buyer guides: team voice, brand rules and the key internal links", () => {
  for (const s of SLUGS) {
    const p = getPost(s)!;
    assert.ok(p, s);
    const text = `${p.title} ${p.h1} ${p.description} ${p.body} ${JSON.stringify(p.faqs)}`;
    assert.doesNotMatch(text, /stripe|website health|mardav|jadaun/i, s);
    assert.doesNotMatch(p.body, /\b(I|I'm|I've|my|our founder)\b/, `${s} must not use a first-person founder voice`);
    assert.ok(p.title.length <= 60, `${s} title ${p.title.length}`);
    assert.ok(p.description.length >= 110 && p.description.length <= 158, `${s} description ${p.description.length}`);
    assert.ok(p.related.length >= 2 && p.related.every((r) => POSTS.some((x) => x.slug === r)), `${s} related slugs`);
    for (const href of ["/tools/bulk-ssl-domain-checker", "/for-agencies", "/for-freelancers", "/wordpress-monitoring", "/shopify-monitoring", "/pricing"]) {
      assert.ok(p.body.includes(`](${href})`), `${s} must link to ${href}`);
    }
  }
});

test("buyer guides: prices match the plans", () => {
  const body = getPost(SLUGS[0])!.body;
  for (const m of ["Starter | $5/month | 10", "Pro | $12/month | 30", "Business | $24/month | 100"]) assert.ok(body.includes(m), m);
});

test("comparison guide: dated, sourced claims and the honest limits", () => {
  const body = getPost(SLUGS[2])!.body;
  assert.match(body, /21 December 2026/);
  assert.match(body, /compare\/uptimerobot-alternative/);
  assert.match(body, /compare\/better-stack-alternative/);
  assert.match(body, /No free plan/);
});
