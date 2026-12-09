import type { BlogPost } from "../types";
import body from "./paid-website-launch-checklist.md";

export const post: BlogPost = {
  slug: "paid-website-launch-checklist",
  title: "What to Check Before Your Paid Website Goes Live",
  h1: "What to check before your paid website goes live: a pre-launch checklist",
  description:
    "A pre-launch checklist for paid websites: uptime, SSL, domain expiry, checkout, refund and policy pages, transactional emails, the sitemap and mobile layout.",
  category: "uptime",
  query: "website launch checklist / paid website pre-launch checklist",
  published: "2026-12-09",
  updated: "2026-12-09",
  body,
  related: ["website-maintenance-checklist", "ssl-certificate-expired", "what-happens-when-a-domain-expires"],
  faqs: [
    {
      q: "What should I check before launching a paid website?",
      a: "Check that the site is up on every address, HTTPS works with a valid certificate, the domain isn't close to expiry, a full test purchase works, the refund, terms and privacy pages open, transactional emails arrive, the sitemap is right and the layout works on a phone.",
    },
    {
      q: "How do I test checkout before going live?",
      a: "Use your payment provider's test mode and complete a full purchase: pricing page, checkout, confirmation page, access or download, and the receipt email. After switching to live mode, open the checkout once more without paying to confirm it isn't still in test mode.",
    },
    {
      q: "Why do refund policy and terms pages need checking?",
      a: "Buyers and payment providers link to them from checkout and receipts. If one returns a 404, buyers lose trust at the moment they're deciding to pay.",
    },
  ],
};
