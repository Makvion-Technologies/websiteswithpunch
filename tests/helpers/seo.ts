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

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00A0",
  middot: "\u00B7",
  mdash: "\u2014",
  ndash: "\u2013",
  "#39": "'",
  "#x27": "'",
};

/** Decode HTML entities in one pass so `&amp;lt;` stays `&lt;` and is never unescaped twice. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|#39|#x27|nbsp|middot|mdash|ndash);/gi, (_m, raw: string) => {
    const key = raw.toLowerCase();
    if (key in NAMED_ENTITIES) return NAMED_ENTITIES[key];
    if (key.startsWith("#x")) {
      const cp = Number.parseInt(key.slice(2), 16);
      return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : _m;
    }
    if (key.startsWith("#")) {
      const cp = Number.parseInt(key.slice(1), 10);
      return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : _m;
    }
    return _m;
  });
}

const HIDDEN = new Set(["script", "style", "noscript"]);

function tagNameAt(html: string, from: number): { name: string; close: boolean; end: number } | null {
  if (html.charCodeAt(from) !== 60 /* < */) return null;
  let i = from + 1;
  const n = html.length;
  while (i < n && (html[i] === " " || html[i] === "\t" || html[i] === "\n" || html[i] === "\r")) i++;
  const close = html[i] === "/";
  if (close) i++;
  const start = i;
  while (i < n) {
    const c = html.charCodeAt(i);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 45) i++;
    else break;
  }
  if (i === start) return null;
  const end = html.indexOf(">", i);
  return { name: html.slice(start, i).toLowerCase(), close, end: end === -1 ? n : end + 1 };
}

function skipUntilClose(html: string, from: number, name: string): number {
  let i = from;
  const n = html.length;
  while (i < n) {
    if (html.charCodeAt(i) === 60 /* < */) {
      const tag = tagNameAt(html, i);
      if (tag && tag.close && tag.name === name) return tag.end;
    }
    i++;
  }
  return n;
}

/**
 * Visible text of an HTML document: a character-level tokenizer (not a tag-filter regexp) drops
 * comments, tags, and script/style/noscript bodies, then decodes entities once.
 */
export function visibleText(html: string): string {
  let out = "";
  let i = 0;
  const n = html.length;
  while (i < n) {
    if (html.charCodeAt(i) !== 60 /* < */) {
      const start = i;
      i = html.indexOf("<", start);
      if (i === -1) {
        out += html.slice(start);
        break;
      }
      out += html.slice(start, i);
      continue;
    }
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (html.startsWith("<!", i) || html.startsWith("<?", i)) {
      const end = html.indexOf(">", i + 2);
      i = end === -1 ? n : end + 1;
      continue;
    }
    const tag = tagNameAt(html, i);
    if (!tag) {
      out += "<";
      i++;
      continue;
    }
    i = tag.end;
    if (!tag.close && HIDDEN.has(tag.name)) i = skipUntilClose(html, i, tag.name);
  }
  return decodeEntities(out).replace(/\s+/g, " ");
}
