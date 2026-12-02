/** Public site facts shared by metadata, robots, sitemap, manifest and JSON-LD. */
export const SITE_URL = "https://www.websiteswithpunch.com";
export const SITE_NAME = "Websites With Punch";
/** Root title template for pages that give a plain string title: adds 21 characters, so keep those titles short. */
export const TITLE_TEMPLATE = `%s · ${SITE_NAME}`;
/** Common ways people type the brand; used as schema.org alternateName. */
export const SITE_ALT_NAMES = ["WebsitesWithPunch", "websiteswithpunch.com", "Websites Punch", "Website Punch", "Web Sites With Punch", "WWP"];
export const TAGLINE = "Spot website problems before your customers do.";
export const SITE_DESCRIPTION =
  "Website monitoring for uptime, SSL certificate expiry and domain expiry, with email and Slack alerts, status pages and a weekly report, on one dashboard. Plans from $5/month for 10 sites, with a 30-day free trial.";
/** Browser UI colour: the page background in each theme. */
export const THEME_LIGHT = "#f6f5f2";
export const THEME_DARK = "#2f3237";
/** Search engines should not index signed-in or one-off pages. */
export const NO_INDEX = { index: false, follow: false } as const;
