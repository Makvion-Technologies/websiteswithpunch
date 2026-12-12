import type { SolutionContent } from "@/components/seo/SolutionPage";
import type { RelatedLink } from "@/components/seo/types";
import { byCadence } from "@/lib/monitor/config";
import { HEARTBEATS } from "@/lib/heartbeats/config";
import { agencySites, freelancerSites, portfolioRows, shopifySites, storeRows, wordpressSites, wpRows } from "@/content/buyer/sample";

const L = {
  uptime: (body: string): RelatedLink => ({ href: "/uptime-monitoring", title: "Uptime monitoring", body }),
  ssl: (body: string): RelatedLink => ({ href: "/ssl-certificate-monitoring", title: "SSL monitoring", body }),
  domain: (body: string): RelatedLink => ({ href: "/domain-expiry-monitoring", title: "Domain expiry monitoring", body }),
  status: (body: string): RelatedLink => ({ href: "/status-pages", title: "Status pages", body }),
  reports: (body: string): RelatedLink => ({ href: "/weekly-reports", title: "Weekly reports", body }),
  alerts: (body: string): RelatedLink => ({ href: "/website-alerts", title: "Alerts", body }),
  calendar: (body: string): RelatedLink => ({ href: "/expiry-calendar", title: "Expiry calendar", body }),
  cron: (body: string): RelatedLink => ({ href: "/cron-job-monitoring", title: "Cron job monitoring", body }),
};
const C = {
  uptimerobot: { href: "/compare/uptimerobot-alternative", title: "UptimeRobot alternative", body: "" },
  betterstack: { href: "/compare/better-stack-alternative", title: "Better Stack alternative", body: "" },
  pingdom: { href: "/compare/pingdom-alternative", title: "Pingdom alternative", body: "" },
  statuscake: { href: "/compare/statuscake-alternative", title: "StatusCake alternative", body: "" },
  kuma: { href: "/compare/uptime-kuma-alternative", title: "Uptime Kuma alternative", body: "" },
};

const CHECKS = byCadence("Uptime checked every minute on paid plans", "Daily checks plus on-demand rechecks");

export const agencies: SolutionContent = {
  path: "/for-agencies",
  title: "Website Monitoring for Web Agencies – Client Sites, SSL & Domains",
  description:
    "Monitor every client site's uptime, SSL and domain expiry on one dashboard, with status pages per client and weekly reports. Priced by sites, not seats. 30-day free trial.",
  eyebrow: "For web agencies",
  h1: "Website monitoring for web agencies",
  intro: "Every client site, certificate and domain renewal on one calm dashboard, so the next outage or expiry is something you catch, not something a client reports.",
  facts: ["Up to 500 client sites", "Bulk SSL & domain expiry tracking", "A status page per client", "Priced by sites, not seats"],
  hero: { kind: "monitors", sites: agencySites, plan: "Business", active: 64, limit: 100, label: "Example agency dashboard: client sites with status, response time, SSL and domain days left; one store is down." },
  without: "Renewals live in a dozen registrar and host accounts, and the first sign of an outage is a client's email.",
  withPunch: "One list for the whole portfolio, with expiring certificates and domains turning amber 30 days out.",
  includesTitle: "Everything a client portfolio needs",
  includes: [
    L.uptime(byCadence("Every client site checked every minute, failures confirmed from a second location.", "Every client site checked daily, with rechecks whenever you need a fresh answer.")),
    L.ssl("Days left on every client certificate, amber at 30 days and red at 7."),
    L.domain("Expiry dates across every registrar, read from public registry data."),
    L.status("A public page per client: Pro includes 5, Business 20, up to 50 sites each."),
    L.reports("A weekly email with uptime, incidents and renewals due, ready to forward."),
    L.alerts("Email by default, plus Slack, Discord, Telegram or a signed webhook."),
  ],
  depth: {
    title: "Built for the way agencies look after sites",
    intro: "Different hosts, different registrars, one place to see what needs attention.",
    useCases: [
      { who: "Onboarding", title: "Audit a new client in two minutes", body: "Paste their domains into the free bulk checker to see SSL and domain expiry before you take over the account." },
      { who: "Retainers", title: "Show the care you're paid for", body: "Status pages and weekly reports turn monitoring into something the client can see." },
      { who: "Renewals", title: "One renewal list, every registrar", body: "Certificates and domains sorted by days left, plus an expiry calendar feed for your team calendar." },
    ],
    panel: { kind: "renewals", rows: portfolioRows, label: "Example bulk check of five client domains, sorted by soonest expiry." },
    stepsTitle: "Set up a whole portfolio in an afternoon",
    steps: [
      { title: "Add client sites", body: "Add each URL. The first check runs straight away: status, response time, SSL and domain." },
      { title: "Group them for clients", body: "Create a status page per client, connect your team's Slack and turn on the weekly report." },
      { title: "Catch it first", body: "Outages and renewals land in your inbox and channels before a client notices." },
    ],
    compare: [C.uptimerobot, C.betterstack],
    faqs: [
      { q: "Do you charge per team member?", a: "No. Plans are priced by the number of monitored sites: Starter 10, Pro 30, Business 100, and Custom grows 25 sites at a time up to 500." },
    ],
  },
  fit: "business",
  fitNote: "Business covers 100 client sites and 20 status pages for $24/month. Custom adds 25 sites for $5/month at a time, up to 500.",
  sections: [
    {
      h: "Why agencies need monitoring that isn't enterprise software",
      p: [
        "Most client outages aren't dramatic. A certificate fails to renew after a DNS change, a domain lapses in an account the client opened years ago, or a plugin update takes a site down overnight. Enterprise incident tools are built for on-call teams, with per-seat pricing to match. An agency needs something simpler: is every client site up, and what expires next?",
        "Websites With Punch answers those two questions for the whole portfolio. Start with the [free bulk SSL & domain checker](/tools/bulk-ssl-domain-checker) to see where your client sites stand today, then add them to a plan for ongoing checks.",
      ],
    },
    {
      h: "What it doesn't do",
      p: ["There's no phone-call escalation, on-call rota or multi-region synthetic testing, and status pages live at websiteswithpunch.com/status/your-name (custom domains aren't supported yet). If you need those, a dedicated incident platform is a better fit."],
    },
  ],
  faqs: [
    { q: "How many client sites can I monitor?", a: "Starter covers 10 sites, Pro 30, Business 100, and Custom up to 500, all from one account." },
    { q: "Can each client have their own status page?", a: "Yes. Pro includes 5 status pages and Business 20, each with up to 50 sites, at websiteswithpunch.com/status/your-name." },
    { q: "Is there a free trial?", a: "Starter is free for 30 days for up to 10 sites. The bulk SSL & domain checker is free with no account at all." },
  ],
};

export const freelancers: SolutionContent = {
  path: "/for-freelancers",
  title: "Website Monitoring for Freelance Web Developers – Client Sites",
  description:
    "Monitor your retainer clients' sites for downtime, SSL and domain expiry, with instant email alerts before clients notice. Simple flat pricing from $5/month, 30 days free.",
  eyebrow: "For freelancers",
  h1: "Website monitoring for freelance web developers",
  intro: "Keep an eye on every site you've built or maintain, and hear about downtime and expiring certificates before your client does.",
  facts: ["Down and recovery emails", "SSL and domain days left", "Status page for clients", "Flat pricing from $5/month"],
  hero: { kind: "monitors", sites: freelancerSites, plan: "Pro", active: 18, limit: 30, label: "Example freelancer dashboard: three client sites, one domain 5 days from expiry and one certificate at 26 days." },
  without: "A client emails at 11 pm: the site shows a security warning. The certificate expired three days ago.",
  withPunch: "The certificate turned amber a month earlier, and you renewed it on a Tuesday afternoon.",
  includesTitle: "What you get for your retainer clients",
  includes: [
    L.uptime(CHECKS + ", with one email when a site goes down and one when it's back."),
    L.ssl("Catch failed auto-renewals weeks before browsers start warning visitors."),
    L.domain("Expiry dates for client-owned domains, without their registrar login."),
    L.status("Share a status page link in your handover notes."),
    L.reports("Forward the weekly summary as a simple record of the care you provide."),
    L.calendar("Every renewal on one agenda, with a private calendar feed."),
  ],
  depth: {
    title: "Small portfolio, big responsibility",
    intro: "You're the one clients call. Monitoring makes sure you're also the first to know.",
    useCases: [
      { who: "Retainers", title: "Back up your monthly fee", body: "Uptime history and weekly reports show the client their site was watched every week." },
      { who: "Handover", title: "Hand off with a status link", body: "Give clients a status page link instead of a promise to keep an eye on things." },
      { who: "Pitching", title: "Open with a free audit", body: "Run a prospect's domains through the free bulk checker and lead with what's about to expire." },
    ],
    panel: { kind: "renewals", rows: portfolioRows, label: "Example bulk check: five client domains sorted by soonest SSL or domain expiry." },
    stepsTitle: "Up and running in five minutes",
    steps: [
      { title: "Start the free trial", body: "Starter covers 10 sites free for 30 days; Pro covers 30." },
      { title: "Add your client sites", body: "Paste each URL and see status, SSL and domain days left right away." },
      { title: "Get the email first", body: "Down, recovered and expiring soon, sent to you, not to your client." },
    ],
    compare: [C.uptimerobot, C.kuma],
    faqs: [
      { q: "Will my clients get emails from you?", a: "No. Alerts and weekly reports go to your account address and any channels you connect. Clients only see what you share, such as a status page link." },
    ],
  },
  fit: "pro",
  fitNote: "Most freelancers start on Pro: 30 sites, 10 alert channels and 5 status pages for $12/month. Starter covers 10 sites for $5.",
  sections: [
    {
      h: "Why freelancers monitor client sites",
      p: [
        "When a client site breaks, it doesn't matter whose host or registrar caused it: you're the one they call. The common failures are slow and quiet: an auto-renewing certificate that stopped renewing, a domain on a client's old credit card, a host that started timing out after an update.",
        "Websites With Punch checks uptime, SSL and domain expiry for every site you look after, and emails you when something changes. Try the [free bulk checker](/tools/bulk-ssl-domain-checker) on your current clients to see what's coming up.",
      ],
    },
  ],
  faqs: [
    { q: "How much does it cost?", a: "Starter is $5/month for 10 sites after a 30-day free trial. Pro is $12/month for 30 sites, and Business $24/month for 100." },
    { q: "Do I need my clients' hosting or registrar logins?", a: "No. Uptime and SSL are checked from the outside, and domain expiry is read from public registry data. You only need the URL." },
  ],
};

export const wordpress: SolutionContent = {
  path: "/wordpress-monitoring",
  title: "WordPress Website Monitoring – Uptime, SSL & Domain Alerts",
  description:
    "Monitor WordPress sites for downtime, SSL auto-renewal failures and domain expiry" + (HEARTBEATS ? ", plus WP-Cron heartbeats" : "") + ". No plugin needed. From $5/month, 30-day free trial.",
  eyebrow: "WordPress monitoring",
  h1: "WordPress website monitoring, no plugin required",
  intro: "Know when a WordPress site goes down after an update, when its certificate fails to renew, or when its domain is close to expiring. We check from the outside, so there's nothing to install.",
  facts: ["No plugin to install", "Catches plugin-update outages", "SSL auto-renewal checks", HEARTBEATS ? "WP-Cron heartbeat monitoring" : "Domain expiry tracking"],
  hero: { kind: "monitors", sites: wordpressSites, plan: "Pro", active: 21, limit: 30, label: "Example dashboard of WordPress sites: one returning HTTP 500 after an update, one certificate 6 days from expiry." },
  without: "An auto-update breaks a plugin overnight. The site shows a critical error until someone happens to visit.",
  withPunch: "The HTTP 500 is caught, you get one email, and you roll back before the morning traffic arrives.",
  includesTitle: "Monitoring for every WordPress site you run",
  includes: [
    L.uptime("Catch the critical error page and white screens after a plugin or theme update."),
    L.ssl("Verify that Let's Encrypt or host-managed certificates actually renewed."),
    L.domain("Expiry dates for every site's domain, wherever it's registered."),
    ...(HEARTBEATS ? [L.cron("Ping a heartbeat from WP-Cron or a server cron job to catch missed backups.")] : []),
    L.alerts("Email by default, plus Slack, Discord, Telegram or a webhook."),
    L.reports("A weekly summary of uptime, incidents and renewals across your sites."),
  ],
  depth: {
    title: "Where WordPress sites usually break",
    intro: "Updates, renewals and hosting changes, caught from the outside.",
    useCases: [
      { who: "Updates", title: "Plugin and theme updates", body: "An update that triggers a fatal error returns HTTP 500. You get one email, then a recovery email when it's fixed." },
      { who: "Hosting", title: "Cheap hosting slowdowns", body: "Response times over 90 days show when a shared host starts to struggle under traffic." },
      { who: HEARTBEATS ? "WP-Cron" : "Renewals", title: HEARTBEATS ? "Scheduled tasks that stop" : "Certificates that didn't renew", body: HEARTBEATS ? "Backups and scheduled posts depend on WP-Cron. A heartbeat tells you when a run is missed." : "Let's Encrypt renewals fail after DNS or host changes. Days left turn amber at 30 and red at 7." },
    ],
    panel: { kind: "renewals", rows: wpRows, label: "Example bulk check of WordPress domains, sorted by soonest expiry." },
    stepsTitle: "Monitor a WordPress site in a minute",
    steps: [
      { title: "Add the site URL", body: "No plugin, no API key. We check the public site the way a visitor's browser does." },
      { title: "See the first check", body: "Status code, response time, SSL days left and domain days left, right away." },
      { title: "Get told when it breaks", body: "One email when it goes down, one when it's back, and warnings before renewals." },
    ],
    compare: [C.uptimerobot, C.kuma],
    faqs: [
      { q: "Do I need to install a WordPress plugin?", a: "No. Monitoring runs from outside your site, so there's nothing to install or update, and it keeps working even when WordPress itself is broken." },
    ],
  },
  fit: "pro",
  fitNote: "Running a handful of WordPress sites? Starter covers 10 for $5/month. Pro covers 30 for $12, Business 100 for $24.",
  sections: [
    {
      h: "Why monitor WordPress from the outside",
      p: [
        "A monitoring plugin runs inside WordPress, so when PHP crashes, the database is down or the host is unreachable, the plugin goes down with it. An external check sees what visitors see: whether the site answers, with what status code, and how fast.",
        "It also catches what WordPress can't see: a certificate that didn't renew at the host, or a domain about to expire at the registrar. Check several sites at once with the [free bulk SSL & domain checker](/tools/bulk-ssl-domain-checker).",
      ],
    },
  ],
  faqs: [
    { q: "Does it work with any WordPress host?", a: "Yes. Managed WordPress, shared hosting, a VPS or WordPress.com with a custom domain all work, because we check the public URL." },
    { q: "Will it catch the WordPress critical error page?", a: "When WordPress hits a fatal error it usually returns HTTP 500, which we record as down and email you about. A page that returns 200 with an error message on it is recorded as up." },
  ],
};

export const shopify: SolutionContent = {
  path: "/shopify-monitoring",
  title: "Shopify Store Monitoring – Uptime, Custom Domain & SSL Checks",
  description:
    "Monitor Shopify storefront uptime and your custom domain's SSL and expiry date, with instant alerts for merchants and Shopify agencies. From $5/month, 30-day free trial.",
  eyebrow: "Shopify monitoring",
  h1: "Shopify store monitoring for merchants and agencies",
  intro: "Shopify runs the platform, but your custom domain, DNS and renewal dates are still yours. Know the moment your storefront stops answering or your domain is close to lapsing.",
  facts: ["Storefront uptime checks", "Custom domain expiry", "SSL certificate checks", "Alerts for every store"],
  hero: { kind: "monitors", sites: shopifySites, plan: "Pro", active: 16, limit: 30, label: "Example dashboard of Shopify stores: one not responding, one custom domain 12 days from expiry." },
  without: "The custom domain renews on a card that expired last month. The store goes dark on a sale weekend.",
  withPunch: "The domain turns amber 30 days out, and you renew it long before the sale.",
  includesTitle: "What we watch for every store",
  includes: [
    L.uptime("Check the storefront on your custom domain the way a shopper's browser loads it."),
    L.domain("Expiry dates for custom domains bought outside Shopify, at any registrar."),
    L.ssl("Spot certificate problems after a DNS change or domain move."),
    L.alerts("Email, Slack, Discord, Telegram or a webhook when a store stops answering."),
    L.status("A public status page for a store or for every client store you manage."),
    L.reports("Weekly uptime, incidents and renewals across all your stores."),
  ],
  depth: {
    title: "What can still go wrong on Shopify",
    intro: "The platform is hosted, but the domain, DNS and the parts around it are yours to look after.",
    useCases: [
      { who: "Merchants", title: "A lapsed custom domain", body: "If the domain expires at a third-party registrar, shoppers can't reach the store at all. Days left stay in view." },
      { who: "Agencies", title: "DNS changes during a migration", body: "Moving a client to Shopify means DNS changes. A check right after the switch confirms the store and certificate work." },
      { who: "Launches", title: "Sale days and launches", body: "Recheck on demand or turn on auto refresh while a launch or sale is live." },
    ],
    panel: { kind: "renewals", rows: storeRows, label: "Example bulk check of four store domains, sorted by soonest expiry." },
    stepsTitle: "Monitor a Shopify store in a minute",
    steps: [
      { title: "Add the store URL", body: "Use the custom domain shoppers type, such as yourstore.com. No app to install." },
      { title: "See the first check", body: "Status, response time, SSL and domain days left, right away." },
      { title: "Alerts when it matters", body: "One email when the store stops answering, one when it's back, and warnings before the domain lapses." },
    ],
    compare: [C.uptimerobot, C.pingdom],
    faqs: [
      { q: "Do I need to install a Shopify app?", a: "No. We check your storefront's public URL from the outside, so there's no app, no API access and nothing in your theme to change." },
    ],
  },
  fit: "starter",
  fitNote: "One store or a few? Starter covers 10 sites for $5/month. Agencies managing client stores usually pick Pro (30) or Business (100).",
  sections: [
    {
      h: "Why monitor a hosted Shopify store",
      p: [
        "Shopify keeps the platform running, but a store can still disappear for reasons outside its status page: a custom domain that expired at another registrar, DNS records changed during a migration, or a certificate that couldn't be issued after a domain move.",
        "Websites With Punch checks the address your shoppers actually use and keeps the domain's expiry date in view. Check several store domains at once with the [free bulk SSL & domain checker](/tools/bulk-ssl-domain-checker).",
      ],
    },
  ],
  faqs: [
    { q: "Shopify already provides SSL. Why check it?", a: "Shopify issues certificates for connected domains, but issuance can fail after DNS changes or a domain move. A daily check confirms the certificate shoppers see is valid." },
    { q: "Can I monitor a myshopify.com address?", a: "Yes, any public URL works. Most stores monitor their custom domain, since that's what shoppers use and what can expire." },
  ],
};
