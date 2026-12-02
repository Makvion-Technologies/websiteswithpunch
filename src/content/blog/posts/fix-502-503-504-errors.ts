import type { BlogPost } from "../types";
import body from "./fix-502-503-504-errors.md";

export const post: BlogPost = {
  slug: "fix-502-503-504-errors",
  title: "502 vs 503 vs 504 Errors: Differences & Fixes",
  h1: "502 vs 503 vs 504 errors: the differences and how to fix each",
  description:
    "502 vs 503 vs 504 explained: a bad gateway, an unavailable server or a gateway timeout. See who sends each, a comparison table and how to fix every one.",
  category: "fixes",
  query: "502 vs 503 vs 504 / 502 vs 504 / 503 vs 504",
  published: "2026-11-11",
  updated: "2026-11-11",
  body,
  related: ["why-is-my-website-down", "website-maintenance-without-hurting-seo", "err-too-many-redirects"],
  faqs: [
    {
      q: "What is the difference between 502, 503 and 504 errors?",
      a: "502 Bad Gateway: a proxy got an invalid or no response from the server behind it. 503 Service Unavailable: the server is overloaded or in maintenance and says so. 504 Gateway Timeout: the proxy waited too long for the server behind it.",
    },
    {
      q: "What is the difference between a 502 and a 504 error?",
      a: "Both come from a proxy or gateway. A 502 means the server behind it refused the connection or sent an invalid response; a 504 means it didn't answer in time.",
    },
    {
      q: "What is the difference between a 503 and a 504 error?",
      a: "A 503 is sent deliberately by a server that can't take the request right now, often with a Retry-After header. A 504 comes from a proxy that gave up waiting for a slow or unresponsive server behind it.",
    },
    {
      q: "Is a 503 error my fault or my host's?",
      a: "Either. A 503 means the server chose not to handle the request: maintenance mode, overload, account resource limits or no healthy backends. Check for a stuck maintenance file first.",
    },
    {
      q: "Do 5xx errors hurt SEO?",
      a: "Briefly, no. Google slows crawling when it sees 5xx errors, and URLs that keep returning them are eventually dropped from the index.",
    },
  ],
};
