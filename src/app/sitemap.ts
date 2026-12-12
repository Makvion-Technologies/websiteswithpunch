import type { MetadataRoute } from "next";
import { BLOG_UPDATED, POSTS } from "@/content/blog";
import { COMPETITORS } from "@/content/compare/competitors";
import { CHECKED_ISO } from "@/content/compare/wwp";
import { SITES } from "@/content/is-down";
import { FEATURE_LINKS, SOLUTION_LINKS, TOOL_LINKS } from "@/content/links";
import { SITE_URL } from "@/lib/site-config";

/** Public, indexable routes only (auth, app and API pages are excluded). */
export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date("2026-11-25");
  const legal = new Date("2026-10-05");
  const buyer = new Date("2026-12-12"); // feature pages deepened + solution pages added
  const billingTerms = new Date("2026-11-25"); // terms + refund policy: paid-only plans and the Starter trial
  const page = (
    path: string,
    priority: number,
    changeFrequency: "weekly" | "monthly" | "yearly" = "monthly",
    lastModified: Date = updated,
  ) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "weekly"),
    page("/pricing", 0.8),
    page("/features", 0.8),
    ...FEATURE_LINKS.map((l) => page(l.href, 0.8, "monthly", buyer)),
    ...SOLUTION_LINKS.map((l) => page(l.href, 0.8, "monthly", buyer)),
    page("/tools", 0.8, "weekly"),
    page("/is-down", 0.8, "weekly"),
    ...SITES.map((s) => page(`/is-down/${s.host}`, 0.7, "weekly")),
    page("/compare", 0.8, "monthly", new Date(CHECKED_ISO)),
    ...COMPETITORS.map((c) => page(`/compare/${c.slug}`, 0.8, "monthly", new Date(CHECKED_ISO))),
    page("/blog", 0.7, "weekly", new Date(BLOG_UPDATED)),
    ...POSTS.map((p) => page(`/blog/${p.slug}`, 0.6, "monthly", new Date(p.updated))),
    page("/referrals", 0.5),
    ...TOOL_LINKS.map((l) => page(l.href, 0.8, "weekly")),
    page("/contact", 0.5, "yearly", legal),
    page("/terms", 0.3, "yearly", billingTerms),
    page("/privacy", 0.3, "yearly", legal),
    page("/refund-policy", 0.3, "yearly", billingTerms),
    page("/cookie-policy", 0.3, "yearly", legal),
  ];
}
