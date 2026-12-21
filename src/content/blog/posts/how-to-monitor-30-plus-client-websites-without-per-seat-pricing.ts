import type { BlogPost } from "../types";
import body from "./how-to-monitor-30-plus-client-websites-without-per-seat-pricing.md";

export const post: BlogPost = {
  slug: "how-to-monitor-30-plus-client-websites-without-per-seat-pricing",
  title: "Monitor 30+ Client Websites Without Per-Seat Pricing",
  h1: "How to monitor 30+ client websites without per-seat or per-monitor pricing",
  description:
    "How agencies and freelancers watch 30+ client sites for uptime, SSL and domain expiry on flat per-site pricing, with a setup that takes an afternoon.",
  category: "uptime",
  query: "how to monitor 30 client websites / website monitoring for agencies without per-seat pricing",
  published: "2026-12-21",
  updated: "2026-12-21",
  body,
  related: ["prevent-client-ssl-and-domain-expiry-outages", "website-maintenance-checklist", "uptime-check-intervals"],
  faqs: [
    {
      q: "How do I monitor 30 client websites without paying per seat?",
      a: "Pick a tool that prices by the number of sites rather than the number of users. Websites With Punch charges by site: Pro covers 30 sites for $12/month, Business covers 100 for $24/month, and there are no per-seat charges. Each site covers uptime, SSL and domain expiry together.",
    },
    {
      q: "Can I check all my client domains at once for free?",
      a: "Yes. The free bulk SSL & domain checker takes up to 20 domains per run, needs no account, and lists the SSL and domain expiry date for each one, soonest first.",
    },
    {
      q: "Do my clients receive the alerts?",
      a: "No. Alerts and weekly reports go to your account address and any channels you connect. Clients only see what you share, such as a status page link or a forwarded weekly report.",
    },
    {
      q: "What does Websites With Punch not do?",
      a: "It has no phone call or SMS alerts, on-call schedules, ping or port monitors, or per-person logins, and status pages can't use a custom domain yet. If you need those, a dedicated incident platform is a better fit.",
    },
  ],
};
