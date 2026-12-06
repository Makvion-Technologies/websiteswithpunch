import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { loadPage, renderHtml } from "./helpers/seo";

const split = readFileSync("src/components/layout/SplitLayout.tsx", "utf8");

test("signed-in tool pages hide the marketing rail and use a single full-width column", () => {
  assert.match(split, /\[\.app-shell_&\]:hidden/, "the Related aside is hidden inside .app-shell");
  assert.match(split, /\[\.app-shell_&\]:grid-cols-1/, "the split becomes one column inside .app-shell");
  assert.match(split, /\[\.app-shell_&\]:max-w-none/, "the frame drops its 1152px cap inside .app-shell");
  assert.match(split, /\[\.app-shell_&\]:px-0/, "the frame drops extra padding inside .app-shell");
});

test("guests still get the marketing rail and the trial offer", async () => {
  const { mod } = await loadPage("/tools/ssl-checker/page");
  const html = await renderHtml(createElement(mod.default as never));
  assert.match(html, /aria-label="Related"/);
  assert.match(html, /Monitor your site free/);
  assert.match(html, /Start free trial/);
  assert.doesNotMatch(html, /data-app-shell/);
  assert.doesNotMatch(html, /Go to my dashboard/);
});
