import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
// The helper registers the .md loader, so it must be imported before anything that reads blog posts.
import { canonicalOf, countH1, finalTitle, loadPage, renderHtml, type PageMetadata } from "./helpers/seo";
import sitemap from "../src/app/sitemap";
import { SITE_NAME, SITE_URL } from "../src/lib/site-config";

/**
 * Sitewide SEO guard: every public page in the sitemap must have a final <title> of 30–60 characters
 * (Bing and Google both flag longer ones), a description of 110–158 characters, exactly one <h1>
 * and a canonical URL that equals its sitemap URL. Titles that pass a plain string through the root
 * template (`%s · Websites With Punch`) get +21 characters, which is counted here.
 */
const TITLE = { min: 30, max: 60 };
const DESC = { min: 110, max: 158 };
const ROOT_DEFAULT = `${SITE_NAME}: Uptime, SSL & Domain Expiry Monitoring`;

/** Pages that read the session (cookies/headers), so they can't be rendered outside a request. */
const NOT_RENDERABLE = new Set(["/contact", "/referrals"]);

type Route = { path: string; file: string; params: Record<string, string> };

function routeFor(path: string): Route {
  const blog = /^\/blog\/([^/]+)$/.exec(path);
  if (blog) return { path, file: "/blog/[slug]/page", params: { slug: blog[1] } };
  const down = /^\/is-down\/([^/]+)$/.exec(path);
  if (down) return { path, file: "/is-down/[site]/page", params: { site: down[1] } };
  const cmp = /^\/compare\/([^/]+)$/.exec(path);
  if (cmp) return { path, file: "/compare/[slug]/page", params: { slug: cmp[1] } };
  if (path === "/referrals") return { path, file: "/(app)/referrals/page", params: {} }; // signed-in and public views share one page
  return { path, file: `${path === "/" ? "" : path}/page`, params: {} };
}

const paths = sitemap().map((e) => new URL(e.url).pathname);
const routes = paths.map(routeFor);

test("the sitemap covers every static route, blog post and tool page", () => {
  assert.ok(routes.length >= 45, `only ${routes.length} routes`);
  for (const p of [
    "/", "/pricing", "/features", "/website-alerts", "/status-pages", "/weekly-reports", "/expiry-calendar",
    "/uptime-badges", "/ssl-certificate-monitoring", "/domain-expiry-monitoring", "/tools",
    "/tools/website-down-checker", "/tools/ssl-checker", "/tools/domain-expiry-checker", "/tools/uptime-calculator", "/tools/bulk-ssl-domain-checker",
    "/blog/certbot-auto-renewal", "/blog/fix-502-503-504-errors", "/blog/why-is-my-website-down",
    "/blog/ssl-certificate-expired", "/blog/what-happens-when-a-domain-expires",
  ]) {
    assert.ok(paths.includes(p), `${p} is missing from the sitemap`);
  }
});

test("the is-down pages are noindex, follow and stay out of the sitemap", async () => {
  assert.deepEqual(paths.filter((p) => p === "/is-down" || p.startsWith("/is-down/")), []);
  const { SITES } = await import("../src/content/is-down");
  const pages: [string, Record<string, string>][] = [
    ["/is-down/page", {}],
    ...SITES.map((s): [string, Record<string, string>] => ["/is-down/[site]/page", { site: s.host }]),
  ];
  for (const [file, params] of pages) {
    const { meta } = await loadPage(file, params);
    assert.deepEqual((meta as PageMetadata).robots, { index: false, follow: true }, `${file} ${params.site ?? ""} must be noindex, follow`);
  }
});

const seenTitles = new Map<string, string>();
const seenDescriptions = new Map<string, string>();
const lengths = { title: [99, 0], description: [999, 0] };

for (const r of routes) {
  test(`SEO metadata: ${r.path}`, async () => {
    const { mod, meta } = await loadPage(r.file, r.params);
    const m = meta as PageMetadata;
    const title = finalTitle(m, ROOT_DEFAULT);
    const description = m.description ?? "";

    assert.ok(
      title.length >= TITLE.min && title.length <= TITLE.max,
      `title is ${title.length} chars (want ${TITLE.min}-${TITLE.max}): "${title}"`,
    );
    assert.ok(
      description.length >= DESC.min && description.length <= DESC.max,
      `description is ${description.length} chars (want ${DESC.min}-${DESC.max}): "${description}"`,
    );
    assert.ok(title.split(SITE_NAME).length <= 2, `brand appears twice in the title: "${title}"`);
    assert.ok(!/website health/i.test(`${title} ${description}`), "the brand is Websites With Punch");
    assert.equal(seenTitles.get(title), undefined, `duplicate title with ${seenTitles.get(title)}: "${title}"`);
    assert.equal(seenDescriptions.get(description), undefined, `duplicate description with ${seenDescriptions.get(description)}`);
    seenTitles.set(title, r.path);
    seenDescriptions.set(description, r.path);
    lengths.title = [Math.min(lengths.title[0], title.length), Math.max(lengths.title[1], title.length)];
    lengths.description = [Math.min(lengths.description[0], description.length), Math.max(lengths.description[1], description.length)];

    const canonical = canonicalOf(m);
    assert.equal(canonical, `${SITE_URL}${r.path}`, `canonical must equal the sitemap URL (got ${canonical})`);
    assert.doesNotThrow(() => new URL(canonical as string));
    assert.notEqual((m.robots as { index?: boolean } | undefined)?.index, false, "a sitemap page must be indexable");

    if (NOT_RENDERABLE.has(r.path)) return;
    const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve(r.params) } as never));
    assert.equal(countH1(html), 1, `${r.path} must render exactly one <h1>`);
  });
}

test("length summary", () => {
  console.log(`# ${routes.length} pages: title ${lengths.title[0]}-${lengths.title[1]} chars, description ${lengths.description[0]}-${lengths.description[1]} chars`);
});

test("long hosts: the is-down title stays within 60 characters", async () => {
  const { siteCopy } = await import("../src/content/is-down/copy");
  const { SITES } = await import("../src/content/is-down");
  for (const name of ["Passport Seva", "A".repeat(70), "National Payments Corporation of India Unified Payments Interface"]) {
    const c = siteCopy({ host: "passportindia.gov.in", name, cat: SITES[0].cat, catLabel: SITES[0].catLabel, statusUrl: undefined });
    assert.ok(c.title.length <= 60, `"${c.title}" is ${c.title.length} chars`);
    assert.match(c.title, /^Is .+ Down Right Now\? Live Status Check$/);
    assert.ok(c.description.length >= 110 && c.description.length <= 158, `${c.description.length}: ${c.description}`);
  }
});

test("striking-distance titles target the exact queries", async () => {
  const want: Record<string, RegExp> = {
    "/blog/certbot-auto-renewal": /^Certbot Renew & Auto-Renewal: Force Renew Guide$/,
    "/blog/fix-502-503-504-errors": /^502 vs 503 vs 504 Errors: Differences & Fixes$/,
    "/pricing": /30-Day Free Trial/,
    "/tools/ssl-checker": /SSL Checker.*SSL Certificate/i,
    "/tools/website-down-checker": /Website Down Checker/i,
    "/tools/domain-expiry-checker": /Domain Expiry Checker/i,
    "/tools/uptime-calculator": /Uptime Calculator/i,
    "/tools/bulk-ssl-domain-checker": /^Bulk SSL & Domain Expiry Checker/,
  };
  for (const [path, re] of Object.entries(want)) {
    const r = routeFor(path);
    const { meta } = await loadPage(r.file, r.params);
    assert.match(finalTitle(meta as PageMetadata, ROOT_DEFAULT), re, path);
  }
  const pricing = await loadPage("/pricing/page");
  assert.match(String(pricing.meta.description), /\$5\/mo/);
  assert.match(String(pricing.meta.description), /30-day free trial/);
});
