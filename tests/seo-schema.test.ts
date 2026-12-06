// The helper registers the .md loader, so it must be imported before anything that reads blog posts.
import { jsonLdBlocks, loadPage, nodesOf, renderHtml, visibleText } from "./helpers/seo";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import sitemap from "../src/app/sitemap";
import { breadcrumbList, tourVideoObject } from "../src/lib/seo/structured-data";
import { SITE_URL } from "../src/lib/site-config";

const ISO_WITH_TZ = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

test("visibleText strips any-case script/style and decodes entities in one pass", () => {
  const html = `<!DOCTYPE html><p>Hello&nbsp;&amp; welcome</p><SCRIPT>secret()</SCRIPT><Style>.x{}</style><p>cost &amp;lt; $5 &quot;quoted&quot; &#39;ok&#x27;</p>`;
  const text = visibleText(html);
  assert.ok(!/secret/i.test(text), "script body must be dropped, including upper-case SCRIPT");
  assert.ok(!text.includes(".x{}"), "style body must be dropped");
  assert.match(text, /Hello\s*&\s*welcome/);
  assert.ok(text.includes('&lt;'), "single-pass: &amp;lt; must stay as &lt;, not become <");
  assert.ok(!text.includes("< $5"), "must not double-unescape &amp;lt;");
  assert.ok(text.includes('"quoted"') && text.includes("'ok'"));
});

type Node = Record<string, unknown>;
const asNodes = (v: unknown) => v as Node[];

function assertBreadcrumb(node: Node, where: string) {
  const items = asNodes(node.itemListElement);
  assert.ok(items.length >= 2, `${where}: a BreadcrumbList needs at least Home and the page`);
  items.forEach((it, i) => {
    assert.equal(it["@type"], "ListItem", where);
    assert.equal(it.position, i + 1, `${where}: positions run 1..n`);
    assert.equal(typeof it.name, "string", `${where}: item ${i + 1} has no name`);
    assert.ok((it.name as string).trim().length > 0, `${where}: item ${i + 1} has an empty name ("Unnamed item" in Search Console)`);
    const item = it.item as Node;
    assert.equal(item["@type"], "WebPage", where);
    assert.equal(item.name, it.name, `${where}: item.name must repeat the name`);
    assert.match(String(item["@id"]), /^https:\/\/www\.websiteswithpunch\.com\//, `${where}: item ${i + 1} needs an absolute URL`);
    assert.doesNotThrow(() => new URL(String(item["@id"])));
  });
}

test("breadcrumbList: every item has a name and an absolute URL, Home first", () => {
  const list = breadcrumbList([{ name: "Free tools", href: "/tools" }, { name: "SSL checker", href: "/tools/ssl-checker" }]) as unknown as Node;
  assertBreadcrumb(list, "tools");
  const names = asNodes(list.itemListElement).map((i) => i.name);
  assert.deepEqual(names, ["Home", "Free tools", "SSL checker"]);
  assert.equal((asNodes(list.itemListElement)[0].item as Node)["@id"], `${SITE_URL}/`);
});

test("breadcrumbList: trims names and refuses an empty one", () => {
  const list = breadcrumbList([{ name: "  Is a   site down? ", href: "/is-down" }]) as unknown as Node;
  assert.equal(asNodes(list.itemListElement)[1].name, "Is a site down?");
  assert.throws(() => breadcrumbList([{ name: "   ", href: "/x" }]), /needs a name/);
});

test("VideoObject: required properties and a timezone on uploadDate", () => {
  const v = tourVideoObject() as Node;
  for (const k of ["name", "description", "thumbnailUrl", "uploadDate", "contentUrl"]) {
    assert.ok(v[k] && String(v[k]).length > 0, `VideoObject.${k} is required`);
  }
  assert.match(String(v.uploadDate), ISO_WITH_TZ);
  assert.ok(!Number.isNaN(Date.parse(String(v.uploadDate))));
  assert.match(String(v.contentUrl), /^https:\/\/www\.websiteswithpunch\.com\/video\//);
  assert.match(String((v.thumbnailUrl as string[])[0]), /^https:\/\/www\.websiteswithpunch\.com\/video\//);
});

const paths = sitemap().map((e) => new URL(e.url).pathname);
const fileFor = (p: string): [string, Record<string, string>] => {
  if (p.startsWith("/blog/")) return ["/blog/[slug]/page", { slug: p.slice(6) }];
  if (p.startsWith("/is-down/")) return ["/is-down/[site]/page", { site: p.slice(9) }];
  if (p.startsWith("/compare/")) return ["/compare/[slug]/page", { slug: p.slice(9) }];
  if (p === "/referrals") return ["/(app)/referrals/page", {}];
  return [`${p === "/" ? "" : p}/page`, {}];
};
const SESSION_PAGES = new Set(["/contact", "/referrals"]);

test("structured data on every sitemap page: valid JSON, named breadcrumbs, FAQs match visible text", async () => {
  let breadcrumbs = 0;
  let faqs = 0;
  for (const p of paths) {
    if (SESSION_PAGES.has(p)) continue;
    const [file, params] = fileFor(p);
    const { mod } = await loadPage(file, params);
    const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve(params) } as never));
    const nodes = nodesOf(jsonLdBlocks(html));
    const text = visibleText(html);
    for (const n of nodes) {
      if (n["@type"] === "BreadcrumbList") {
        assertBreadcrumb(n, p);
        breadcrumbs++;
      }
      if (n["@type"] === "FAQPage") {
        faqs++;
        const qs = asNodes(n.mainEntity);
        assert.ok(qs.length > 0, `${p}: empty FAQPage`);
        for (const q of qs) {
          assert.ok(String(q.name).trim() && String((q.acceptedAnswer as Node).text).trim(), `${p}: empty FAQ entry`);
          assert.ok(text.includes(String(q.name)), `${p}: FAQ "${q.name}" is not visible on the page`);
        }
      }
    }
  }
  assert.ok(breadcrumbs >= 200, `only ${breadcrumbs} breadcrumb lists found`);
  assert.ok(faqs >= 200, `only ${faqs} FAQPage blocks found`);
});

test("pages that Search Console flagged emit named breadcrumbs", async () => {
  for (const p of ["/features", "/tools", "/tools/website-down-checker", "/tools/ssl-checker", "/tools/domain-expiry-checker", "/tools/uptime-calculator", "/tools/bulk-ssl-domain-checker", "/website-alerts", "/status-pages", "/weekly-reports", "/expiry-calendar", "/uptime-badges", "/ssl-certificate-monitoring", "/domain-expiry-monitoring", "/uptime-monitoring", "/is-down/zomato.com"]) {
    const [file, params] = fileFor(p);
    const { mod } = await loadPage(file, params);
    const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve(params) } as never));
    const crumbs = nodesOf(jsonLdBlocks(html)).filter((n) => n["@type"] === "BreadcrumbList");
    assert.equal(crumbs.length, 1, `${p} must emit exactly one BreadcrumbList`);
    assertBreadcrumb(crumbs[0], p);
  }
});

test("homepage: VideoObject has a valid uploadDate and every required property", async () => {
  const { mod } = await loadPage("/page");
  const html = await renderHtml(createElement(mod.default as never));
  const video = nodesOf(jsonLdBlocks(html)).find((n) => n["@type"] === "VideoObject");
  assert.ok(video, "homepage must emit a VideoObject");
  for (const k of ["name", "description", "thumbnailUrl", "uploadDate", "contentUrl"]) assert.ok(video[k], `missing ${k}`);
  assert.match(String(video.uploadDate), ISO_WITH_TZ);
});

test("striking-distance posts: FAQ JSON-LD, comparison table and tool links", async () => {
  const want: Record<string, { faq: RegExp[]; links: string[]; text: RegExp[] }> = {
    "certbot-auto-renewal": {
      faq: [/certbot renew do/i, /force renew/i, /automatically/i],
      links: ["/tools/ssl-checker", "/ssl-certificate-monitoring", "/features", "/pricing"],
      text: [/certbot renew --dry-run/, /--force-renewal/, /systemctl list-timers/],
    },
    "fix-502-503-504-errors": {
      faq: [/502, 503 and 504/i, /503 and a 504/i],
      links: ["/tools/website-down-checker", "/tools/ssl-checker", "/uptime-monitoring", "/features", "/pricing"],
      text: [/502 vs 503 vs 504: the short answer/, /Bad Gateway/, /Gateway Timeout/, /Service Unavailable/],
    },
    "why-is-my-website-down": {
      faq: [/everyone or just me/i],
      links: ["/tools/website-down-checker", "/tools/domain-expiry-checker", "/tools/ssl-checker", "/features", "/pricing"],
      text: [/Need an answer right now/],
    },
    "ssl-certificate-expired": {
      faq: [/expires/i],
      links: ["/tools/ssl-checker", "/ssl-certificate-monitoring", "/features", "/pricing"],
      text: [/Check it first/],
    },
    "what-happens-when-a-domain-expires": {
      faq: [],
      links: ["/tools/domain-expiry-checker", "/tools/ssl-checker", "/tools/website-down-checker", "/domain-expiry-monitoring", "/features", "/pricing"],
      text: [],
    },
  };
  for (const [slug, w] of Object.entries(want)) {
    const { mod } = await loadPage("/blog/[slug]/page", { slug });
    const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve({ slug }) } as never));
    const faq = nodesOf(jsonLdBlocks(html)).find((n) => n["@type"] === "FAQPage");
    assert.ok(faq, `${slug}: FAQPage JSON-LD`);
    const names = asNodes(faq.mainEntity).map((q) => String(q.name));
    for (const re of w.faq) assert.ok(names.some((n) => re.test(n)), `${slug}: FAQ ${re}`);
    for (const href of w.links) assert.ok(html.includes(`href="${href}"`), `${slug}: no link to ${href}`);
    const text = visibleText(html);
    for (const re of w.text) assert.match(text, re, slug);
  }
});

test("is-down pages link to the tools, features and pricing in the copy", async () => {
  const { mod } = await loadPage("/is-down/[site]/page", { site: "zomato.com" });
  const html = await renderHtml(createElement(mod.default as never, { params: Promise.resolve({ site: "zomato.com" }) } as never));
  for (const href of ["/tools/website-down-checker", "/tools/ssl-checker", "/tools/domain-expiry-checker", "/tools/uptime-calculator", "/features", "/pricing"]) {
    assert.ok(html.includes(`href="${href}"`), `no link to ${href}`);
  }
});

test("/tools/ssl-checker targets 'ssl checker' and 'check ssl certificate' in the title, H1 and copy", async () => {
  const { mod, meta } = await loadPage("/tools/ssl-checker/page");
  const html = await renderHtml(createElement(mod.default as never));
  const text = visibleText(html);
  assert.match(String((meta.title as { absolute: string }).absolute), /SSL Checker/i);
  assert.match(String((meta.title as { absolute: string }).absolute), /SSL Certificate/i);
  assert.match(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "", /SSL checker/i);
  assert.match(text, /check an SSL certificate/i);
  assert.match(text, /free SSL checker/i);
});

test("bulk checker: FAQ JSON-LD, tool app schema and links to the single tools and monitoring pages", async () => {
  const { mod } = await loadPage("/tools/bulk-ssl-domain-checker/page");
  const html = await renderHtml(createElement(mod.default as never));
  const nodes = nodesOf(jsonLdBlocks(html));
  assert.ok(nodes.some((n) => n["@type"] === "FAQPage"), "FAQPage");
  assert.ok(nodes.some((n) => n["@type"] === "WebApplication"), "WebApplication");
  for (const href of ["/tools/ssl-checker", "/tools/domain-expiry-checker", "/ssl-certificate-monitoring", "/domain-expiry-monitoring", "/expiry-calendar"]) {
    assert.ok(html.includes(`href="${href}"`), `no link to ${href}`);
  }
  assert.ok(!html.includes("mailto:"), "no mailto links");
});

test("the single tools and the SSL / domain feature pages link to the bulk checker", async () => {
  for (const p of ["/tools/ssl-checker", "/tools/domain-expiry-checker", "/ssl-certificate-monitoring", "/domain-expiry-monitoring"]) {
    const { mod } = await loadPage(`${p}/page`);
    const html = await renderHtml(createElement(mod.default as never));
    assert.ok(html.includes('href="/tools/bulk-ssl-domain-checker"'), `${p} must link to the bulk checker`);
  }
});
