import { CUSTOM_MAX_SITES, PLANS } from "@/lib/plans";
import { CHANNEL_LIMIT, STATUS_PAGE_LIMIT } from "@/lib/features/limits";
import { byCadence } from "@/lib/monitor/config";
import type { RowKey } from "./types";

/** Shown on every comparison page ("Last checked") and used as the dateModified in the sitemap. */
export const CHECKED = "December 2026";
export const CHECKED_ISO = "2026-12-05";

export const DISCLAIMER =
  "Details were taken from each company's own pages and documentation and can change. Check the linked sources before you decide.";

const P = PLANS;
const yearly = (n: number) => n * 10; // yearly billing is 10x monthly (2 months free)

/** Our side of every comparison, built from plan and monitor config so it can't drift from the product. */
export const US: Record<RowKey, string> = {
  free: `No free plan for new accounts. Starter starts with a 30-day free trial (card required).`,
  price: `Starter $${P.starter.price}/mo ($${yearly(P.starter.price)}/yr) for ${P.starter.siteLimit} sites, Pro $${P.pro.price}/mo for ${P.pro.siteLimit}, Business $${P.business.price}/mo for ${P.business.siteLimit}, Custom up to ${CUSTOM_MAX_SITES}.`,
  interval: byCadence(
    "Every minute on every paid plan, confirmed from a second location before an alert.",
    "Once a day, plus on-demand rechecks (once a minute per site).",
  ),
  ssl: "On every plan. Checked daily, with emails 30, 7 and 1 day before expiry.",
  domain: "On every plan. Daily registry (RDAP) lookup, with the same 30, 7 and 1 day emails.",
  status: `${STATUS_PAGE_LIMIT.starter} page on Starter, ${STATUS_PAGE_LIMIT.pro} on Pro, ${STATUS_PAGE_LIMIT.business} on Business, on a websiteswithpunch.com address. No custom domain yet.`,
  alerts: `Email on every plan, plus ${CHANNEL_LIMIT.starter}, ${CHANNEL_LIMIT.pro} or ${CHANNEL_LIMIT.business} Slack, Discord, Telegram or webhook channels. No SMS or phone calls.`,
  types: "Website checks (HTTP/HTTPS) with SSL and domain expiry. No ping, port or keyword monitors.",
};

/** Hub matrix cells for us. */
export const US_HUB = {
  free: "No free plan; 30-day trial",
  paid: `From $${P.starter.price}/mo for ${P.starter.siteLimit} sites`,
  interval: byCadence("1 minute (paid plans)", "Daily + on-demand rechecks"),
  expiry: "SSL and domain, every plan",
};

export const TRIAL_LINE = `30 days free, then $${P.starter.price}/month for ${P.starter.siteLimit} sites. Card required, cancel anytime.`;
