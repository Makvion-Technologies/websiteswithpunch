import { readFileSync } from "node:fs";
import { createElement, type ComponentType, type ReactElement } from "react";
import { renderToReadableStream } from "react-dom/server";
import { SessionProvider } from "next-auth/react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { TITLE_TEMPLATE, SITE_URL } from "../../src/lib/site-config";

// Blog bodies are `import body from "./x.md"` (Next bundles them as raw text); do the same under tsx.
require.extensions[".md"] = (m: { exports: unknown }, filename: string) => {
  m.exports = { __esModule: true, default: readFileSync(filename, "utf8") };
};

export type PageModule = {
  default: (props: never) => unknown;
  metadata?: PageMetadata;
  generateMetadata?: (props: { params: Promise<Record<string, string>> }) => Promise<PageMetadata>;
};
export type PageMetadata = {
  title?: string | { absolute?: string; default?: string; template?: string };
  description?: string;
  alternates?: { canonical?: string };
  robots?: { index?: boolean } | string;
};

/** Load a route's page module and its metadata (static `metadata` or `generateMetadata`). */
export async function loadPage(file: string, params: Record<string, string> = {}) {
  const mod = (await import(`../../src/app${file}`)) as PageModule;
  const meta = mod.generateMetadata
    ? await mod.generateMetadata({ params: Promise.resolve(params) })
    : (mod.metadata ?? {});
  return { mod, meta };
}

/** The <title> the browser gets: a plain string goes through the root template, `absolute` doesn't. */
export function finalTitle(meta: PageMetadata, rootDefault: string): string {
  const t = meta.title;
  if (!t) return rootDefault;
  if (typeof t === "string") return TITLE_TEMPLATE.replace("%s", t);
  if (t.absolute) return t.absolute;
  if (t.default) return t.default;
  return rootDefault;
}

export const canonicalOf = (meta: PageMetadata) =>
  meta.alternates?.canonical ? new URL(meta.alternates.canonical, SITE_URL).href : null;

/** Server-render a page element to HTML (async server components and Suspense included). */
export async function renderHtml(el: ReactElement): Promise<string> {
  const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {}, hmrRefresh() {} };
  const stream = await renderToReadableStream(createElement(AppRouterContext.Provider, { value: router as never }, createElement(SessionProvider as unknown as ComponentType<{ session: null }>, { session: null }, el)));
  await stream.allReady;
  return new Response(stream).text();
}

export const countH1 = (html: string) => (html.match(/<h1[\s>]/g) ?? []).length;

export function jsonLdBlocks(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    out.push(JSON.parse(m[1].replace(/\\u003c/g, "<")));
  }
  return out;
}

/** Flatten @graph wrappers into one list of schema.org nodes. */
export function nodesOf(blocks: unknown[]): Record<string, unknown>[] {
  const nodes: Record<string, unknown>[] = [];
  for (const b of blocks as Record<string, unknown>[]) {
    if (Array.isArray(b["@graph"])) nodes.push(...(b["@graph"] as Record<string, unknown>[]));
    else nodes.push(b);
  }
  return nodes;
}

export const visibleText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<!-- -->/g, "")
    .replace(/\s+/g, " ");
