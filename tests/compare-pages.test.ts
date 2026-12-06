// The helper registers the .md loader, so it must be imported before anything that reads blog posts.
import { countH1, finalTitle, jsonLdBlocks, loadPage, nodesOf, renderHtml, visibleText, type PageMetadata } from "./helpers/seo";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import sitemap from "../src/app/sitemap";
import { COMPETITORS } from "../src/content/compare/competitors";
import { hubMeta } from "../src/content/compare/hub";
import { ROW_LABELS, type RowKey } from "../src/content/compare/types";
import { CHECKED } from "../src/content/compare/wwp";
import { PLANS } from "../src/lib/plans";
import { SITE_URL } from "../src/lib/site-config";

/** Comparison pages follow a tighter SEO budget than the sitewide guard (30-60 / 110-158). */
const TITLE = { min: 32, max: 58 };
const DESC = { min: 133, max: 155 };
const ROOT_DEFAULT = "Websites With Punch: Uptime, SSL & Domain Expiry Monitoring";

const pages = [
  { path: "/compare", file: "/compare/page", params: {} as Record<string, string>, expectFaq: true },
  ...COMPETITORS.map((c) => ({ path: `/compare/${c.slug}`, file: "/compare/[slug]/page", params: { slug: c.slug }, expectFaq: true })),
];

async function render(p: (typeof pages)[number]) {
  const { mod, meta } = await loadPage(p.file, p.params);
  const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve(p.params) } as never));
  return { meta: meta as PageMetadata, html };
}

test("the sitemap lists the hub and every comparison page", () => {
  const urls = sitemap().map((e) => e.url);
  for (const p of pages) assert.ok(urls.includes(`${SITE_URL}${p.path}`), `${p.path} is missing from the sitemap`);
});

test("six or more comparison pages, each with a unique slug", () => {
  assert.ok(COMPETITORS.length >= 6);
  assert.equal(new Set(COMPETITORS.map((c) => c.slug)).size, COMPETITORS.length);
});

for (const p of pages) {
  test(`compare page: ${p.path}`, async () => {
    const { meta, html } = await render(p);
    const title = finalTitle(meta, ROOT_DEFAULT);
    const description = meta.description ?? "";
    assert.ok(title.length >= TITLE.min && title.length <= TITLE.max, `title is ${title.length}: "${title}"`);
    assert.ok(description.length >= DESC.min && description.length <= DESC.max, `description is ${description.length}: "${description}"`);
    assert.equal(meta.alternates?.canonical, p.path);
    assert.equal(countH1(html), 1);

    const text = visibleText(html);
    assert.ok(text.includes(`Last checked: ${CHECKED}`), "needs the Last checked line");
    assert.match(text, /can change\. Check the linked sources/, "needs the neutral disclaimer");
    assert.ok(/href="\/signup\?plan=starter(?:&|&amp;)from=compare"/.test(html), "needs the Starter trial CTA");
    assert.ok(html.includes('href="/pricing"'), "needs the See pricing link");
    assert.ok(!/mailto:/i.test(html), "no mailto links");
    assert.ok(!/mardav|website health|jadaun/i.test(text), "no founder voice and no old brand name");
    assert.ok(!/\bI (built|made|created)\b|\bmy (product|tool)\b/i.test(text), "second person, written by the project");

    const nodes = nodesOf(jsonLdBlocks(html));
    const crumbs = nodes.filter((n) => n["@type"] === "BreadcrumbList");
    assert.equal(crumbs.length, 1, "exactly one BreadcrumbList");
    const faq = nodes.find((n) => n["@type"] === "FAQPage");
    assert.ok(faq, "FAQPage JSON-LD");
    for (const q of faq.mainEntity as { name: string }[]) assert.ok(text.includes(q.name), `FAQ "${q.name}" must be visible`);

    // Headings, a scrollable table region and no leftover placeholders.
    assert.ok(/<table/.test(html) && /overflow-x-auto/.test(html), "table sits in a scroll frame");
    assert.ok(!/undefined|\[object Object\]/.test(text), "no leaked placeholders");
  });
}

for (const c of COMPETITORS) {
  test(`compare content: ${c.slug} is complete, sourced and fair`, async () => {
    assert.ok(c.sources.length >= 1);
    for (const s of c.sources) assert.match(s.url, /^https:\/\//);
    assert.ok(c.theyWin.length >= 2, "must say where the other tool is stronger");
    assert.ok(c.weWin.length >= 2 && c.faqs.length >= 3);
    if (c.checklist) {
      assert.ok(c.checklist.length >= 5);
    } else {
      const keys = c.rows.map((r) => r.key).sort();
      assert.deepEqual(keys, (Object.keys(ROW_LABELS) as RowKey[]).sort(), "every table row is filled in");
    }
    const html = (await render({ path: `/compare/${c.slug}`, file: "/compare/[slug]/page", params: { slug: c.slug }, expectFaq: true })).html;
    for (const s of c.sources) assert.ok(html.includes(`href="${s.url}"`), `source ${s.url} is linked`);
    // Our side of the table comes from the plan config.
    for (const needle of [`$${PLANS.starter.price}/mo`, `$${PLANS.pro.price}/mo`, `$${PLANS.business.price}/mo`]) {
      if (!c.checklist) assert.ok(html.includes(needle), `table shows ${needle}`);
    }
  });
}

test("the hub links to every comparison page", async () => {
  const { html } = await render(pages[0]);
  for (const c of COMPETITORS) assert.ok(html.includes(`href="/compare/${c.slug}"`), c.slug);
  assert.equal(hubMeta.path, "/compare");
});

test("internal links: pricing, footer, feature and tool pages and a blog post point at the comparisons", async () => {
  const check = async (file: string, params: Record<string, string>, hrefs: string[]) => {
    const { mod } = await loadPage(file, params);
    const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve(params) } as never));
    for (const h of hrefs) assert.ok(html.includes(`href="${h}"`), `${file} should link to ${h}`);
  };
  await check("/pricing/page", {}, ["/compare", "/compare/uptimerobot-alternative"]);
  await check("/uptime-monitoring/page", {}, ["/compare"]);
  await check("/tools/ssl-checker/page", {}, ["/compare"]);
  await check("/blog/[slug]/page", { slug: "uptime-check-intervals" }, ["/compare", "/compare/uptimerobot-alternative"]);
  const { Footer } = await import("../src/components/Footer");
  const footer = await renderHtml(createElement(Footer as never));
  assert.ok(footer.includes('href="/compare"'), "footer links to /compare");
});
