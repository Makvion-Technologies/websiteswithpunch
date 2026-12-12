import type { Depth } from "@/components/buyer/types";
import { byCadence } from "@/lib/monitor/config";
import { agencySites, freelancerSites, portfolioRows, wordpressSites } from "@/content/buyer/sample";

const C = {
  uptimerobot: { href: "/compare/uptimerobot-alternative", title: "UptimeRobot alternative", body: "" },
  betterstack: { href: "/compare/better-stack-alternative", title: "Better Stack alternative", body: "" },
  pingdom: { href: "/compare/pingdom-alternative", title: "Pingdom alternative", body: "" },
  statuscake: { href: "/compare/statuscake-alternative", title: "StatusCake alternative", body: "" },
  hetrix: { href: "/compare/hetrixtools-alternative", title: "HetrixTools alternative", body: "" },
  kuma: { href: "/compare/uptime-kuma-alternative", title: "Uptime Kuma alternative", body: "" },
};

const monitors = (label: string, sites = agencySites, plan = "Business", active = 37, limit = 100) =>
  ({ kind: "monitors" as const, sites, plan, active, limit, label });
const renewals = (label: string, rows = portfolioRows) => ({ kind: "renewals" as const, rows, label });

/** Use cases, panel, steps, comparison links and extra FAQs for each feature page (keyed by path). */
export const FEATURE_DEPTH: Record<string, Depth> = {
  "/uptime-monitoring": {
    title: "Know a client site is down before the client does",
    intro: "One list for every site you're responsible for, with the broken ones easy to spot.",
    useCases: [
      { who: "Agencies", title: "A portfolio view, not 40 browser tabs", body: "Every client site's status, response time and last check on one dashboard, with a down site flagged in red." },
      { who: "Freelancers", title: "Fix it before the angry email", body: "Get the down email, fix the host or plugin, and reply with the cause and the fix before anyone else notices." },
      { who: "Site owners", title: "Proof of how your host performs", body: "Up to 90 days of uptime and response time, so a slow or flaky host shows up in numbers, not hunches." },
    ],
    panel: monitors("Example dashboard: three client sites, one down with HTTP 503, with SSL and domain days left on each card."),
    stepsTitle: "From URL to alert in three steps",
    steps: [
      { title: "Add your sites", body: "Paste a URL per site. The first check runs right away: status, response time, SSL and domain." },
      { title: byCadence("We check every minute", "We check every day"), body: byCadence("Background checks run every minute on paid plans, and a failure is confirmed from a second location.", "A background check runs daily, and Recheck or auto refresh gives you a fresh answer whenever you need one.") },
      { title: "You get one clear email", body: "One email when a site goes down and one when it's back, plus Slack, Discord, Telegram or a webhook if you connect them." },
    ],
    compare: [C.uptimerobot, C.betterstack],
    faqs: [
      { q: "Can I monitor all my client sites from one account?", a: "Yes. Starter covers 10 sites, Pro 30, Business 100 and Custom up to 500, all on one dashboard. Plans are priced by the number of sites, not by seats." },
    ],
  },
  "/ssl-certificate-monitoring": {
    title: "No more “your connection is not private” on a client site",
    intro: "Certificates renew on different hosts and CDNs. Days left for each one, in one place.",
    useCases: [
      { who: "Agencies", title: "Every certificate, sorted by days left", body: "Client certificates come from different hosts and CDNs. See which ones are inside 30 days without logging in to each." },
      { who: "Freelancers", title: "Catch failed auto-renewals", body: "Auto-renew fails quietly after a DNS or host change. A certificate that stops counting up turns amber, then red." },
      { who: "Site owners", title: "Keep checkout trusted", body: "An expired certificate blocks visitors with a browser warning. You get a heads-up weeks before that happens." },
    ],
    panel: renewals("Example bulk check: five client domains sorted by soonest expiry, one certificate at 9 days and one domain at 5 days."),
    stepsTitle: "How SSL monitoring works",
    steps: [
      { title: "Add the site", body: "We read the certificate your server actually sends: issuer, expiry date and whether browsers trust it." },
      { title: "Daily lookups", body: "Days left are refreshed every day. The card turns amber at 30 days and red at 7." },
      { title: "Warnings before expiry", body: "You get an email as a certificate nears expiry, and renewals due in 30 days appear in the weekly report." },
    ],
    compare: [C.statuscake, C.uptimerobot],
    faqs: [
      { q: "Can I check SSL expiry for many client sites at once?", a: "Yes. The free bulk SSL & domain checker takes up to 20 domains without an account. For ongoing checks, add the sites to a plan and days left are refreshed daily." },
    ],
  },
  "/domain-expiry-monitoring": {
    title: "Stop client domains lapsing in accounts you can't log in to",
    intro: "Domains sit with many registrars and many owners. One renewal list covers them all.",
    useCases: [
      { who: "Agencies", title: "One renewal list across registrars", body: "Client domains are spread across registrars and client-owned accounts. See every expiry date in one list." },
      { who: "Freelancers", title: "Warn the client in time", body: "When a client's domain is 30 days out, you have the date and registrar to send them before it lapses." },
      { who: "Site owners", title: "Don't lose the domain you built on", body: "A lapsed domain takes your site and email down, and can be bought by someone else. Keep the date in view." },
    ],
    panel: renewals("Example bulk check: five domains sorted by soonest expiry, with registration days left highlighted."),
    stepsTitle: "How domain expiry monitoring works",
    steps: [
      { title: "Add the site", body: "We look up the registered domain over RDAP, with WHOIS as a fallback, and read the expiry date." },
      { title: "Days left, refreshed daily", body: "The dashboard counts down, turning amber at 30 days and red at 7." },
      { title: "Renewals in your inbox", body: "Domains due within 30 days show up in the weekly report and on the expiry calendar." },
    ],
    compare: [C.hetrix, C.uptimerobot],
    faqs: [
      { q: "Do I need access to the client's registrar account?", a: "No. Expiry dates are read from public registry data (RDAP or WHOIS), so you only need the domain name. A few country-code registries don't publish a date; those show as not available." },
    ],
  },
  "/status-pages": {
    title: "One status page per client, ready to share",
    intro: "Point clients to a page instead of answering “is the site down?” by email.",
    useCases: [
      { who: "Agencies", title: "A page per client", body: "Pro includes 5 status pages and Business 20, each with up to 50 sites, so every client gets their own link." },
      { who: "Freelancers", title: "Fewer “is it down?” messages", body: "Share one link in your handover notes. Clients check it themselves, and you get fewer panicked emails." },
      { who: "Site owners", title: "Show customers you're on it", body: "Current status and 90 days of daily uptime on a public page, updated from the checks we already run." },
    ],
    panel: monitors("Example dashboard: three client sites behind one status page, one site down.", freelancerSites, "Pro", 18, 30),
    stepsTitle: "How status pages work",
    steps: [
      { title: "Pick a name", body: "Choose the address, websiteswithpunch.com/status/your-name, and a title for the page." },
      { title: "Choose the sites", body: "Add up to 50 of your monitored sites. Status and 90-day history come from the checks we already run." },
      { title: "Share the link", body: "Send it to clients or link it from their site footer. It updates on its own." },
    ],
    compare: [C.betterstack, C.statuscake],
    faqs: [
      { q: "Can each client have their own status page?", a: "Yes. Starter includes 1 status page, Pro 5 and Business 20, and each page can show up to 50 sites. Pages live at websiteswithpunch.com/status/your-name; custom domains aren't supported yet." },
    ],
  },
  "/cron-job-monitoring": {
    title: "Know when a backup or scheduled job quietly stops",
    intro: "Silent failures are the worst kind. A missed ping becomes an email.",
    useCases: [
      { who: "Agencies", title: "Backups you can vouch for", body: "Add a heartbeat to each client's nightly backup, so a missed run is an email, not a surprise during a restore." },
      { who: "Freelancers", title: "WP-Cron and real cron jobs", body: "Ping the URL at the end of a scheduled task. If the ping doesn't arrive on time, you hear about it." },
      { who: "Site owners", title: "Reports, imports and syncs", body: "Inventory syncs, feeds and report jobs fail quietly. A heartbeat makes the failure visible." },
    ],
    panel: monitors("Example dashboard: three monitored WordPress sites, one down.", wordpressSites, "Pro", 12, 30),
    stepsTitle: "How cron job monitoring works",
    steps: [
      { title: "Create a heartbeat", body: "Pick how often the job runs and a grace period. You get a unique ping URL." },
      { title: "Ping it from your job", body: "Add one curl or wget line to the end of the script or crontab entry." },
      { title: "Missed run, one email", body: "If a ping is late past the grace period, we email you, and again when it recovers." },
    ],
    compare: [C.betterstack, C.kuma],
    faqs: [
      { q: "Does it work with WordPress scheduled tasks?", a: "Yes. Run WP-Cron from a real server cron job and add the ping URL after it, or ping from a plugin's scheduled task. A missed run means an email." },
    ],
  },
  "/website-alerts": {
    title: "Alerts where you and your team already work",
    intro: "One email when it breaks, one when it's back. No alert storms.",
    useCases: [
      { who: "Agencies", title: "Route alerts to the team channel", body: "Connect Slack, Discord, Telegram or a signed webhook, so whoever is on hand sees the outage first." },
      { who: "Freelancers", title: "Email first, no noise", body: "One email when a site goes down and one when it recovers. No repeated pings while you're already fixing it." },
      { who: "Site owners", title: "Expiry warnings, too", body: "Alerts cover certificates and domains near expiry as well as downtime, so renewals don't slip." },
    ],
    panel: monitors("Example dashboard: one client store down with HTTP 503, which would trigger a down alert.", agencySites, "Pro", 22, 30),
    stepsTitle: "How alerts work",
    steps: [
      { title: "Email is on by default", body: "Down and recovery emails go to your account address from the first check." },
      { title: "Connect channels", body: "Add Slack, Discord, Telegram or a webhook under Alerts & integrations, and send a test." },
      { title: "One alert per change", body: "You hear once when a site goes down and once when it's back, not every minute in between." },
    ],
    compare: [C.uptimerobot, C.pingdom],
    faqs: [
      { q: "Can alerts go to our agency Slack instead of my inbox?", a: "Yes. Connect a Slack, Discord or Telegram channel, or a signed webhook, under Alerts & integrations. Email alerts can stay on or be switched off." },
    ],
  },
  "/weekly-reports": {
    title: "A weekly summary you can act on, or forward",
    intro: "The week's uptime, incidents and upcoming renewals in one email, without opening the dashboard.",
    useCases: [
      { who: "Agencies", title: "Monday portfolio check", body: "Uptime, incidents and response time for every site, with the quieter sites first so problems stand out." },
      { who: "Freelancers", title: "Something to show for the retainer", body: "Forward the numbers to a client as a simple record that their site was watched all week." },
      { who: "Site owners", title: "Renewals you won't miss", body: "SSL certificates and domains due in the next 30 days are listed in every report." },
    ],
    panel: renewals("Example renewals list: domains sorted by soonest SSL or domain expiry, as listed in the weekly report."),
    stepsTitle: "How weekly reports work",
    steps: [
      { title: "Preview it", body: "See the current week's email from Weekly report in the dashboard before you subscribe." },
      { title: "Opt in", body: "Turn it on and the dashboard shows the next send date. It's included on every plan." },
      { title: "Read or forward", body: "One email a week with uptime, incidents, downtime, response time and renewals due." },
    ],
    compare: [C.uptimerobot, C.statuscake],
    faqs: [
      { q: "Can I share the weekly report with clients?", a: "The report is emailed to your account address. You can forward it to a client as it is; it covers uptime, incidents, response time and renewals due in 30 days." },
    ],
  },
  "/uptime-badges": {
    title: "Show your uptime where people look",
    intro: "Live SVG badges for client footers, docs and READMEs.",
    useCases: [
      { who: "Agencies", title: "A trust signal on client sites", body: "Add a 30-day uptime badge to a client's footer or support page, backed by real checks." },
      { who: "Freelancers", title: "Proof in your portfolio", body: "Show live uptime for the sites you built and maintain, right on your portfolio page." },
      { who: "Developers", title: "Status in the README", body: "Paste the Markdown snippet into a README or docs page to show current status." },
    ],
    panel: monitors("Example dashboard: three sites with status, response time and days left, the data behind each badge.", freelancerSites, "Pro", 14, 30),
    stepsTitle: "How uptime badges work",
    steps: [
      { title: "Pick a site", body: "Open the site in your dashboard and choose a 30-day uptime or current status badge." },
      { title: "Copy the snippet", body: "Markdown and HTML snippets are ready to paste." },
      { title: "It stays current", body: "The SVG updates from our checks, so the badge never goes stale." },
    ],
    compare: [C.uptimerobot, C.kuma],
    faqs: [
      { q: "Can I put a badge on a client's website?", a: "Yes. Badges are plain SVG images with HTML and Markdown snippets, so they work in any site footer, docs page or README." },
    ],
  },
};
