import { PLANS } from "@/lib/plans";
import { byCadence } from "@/lib/monitor/config";
import type { Competitor } from "./types";

const S = PLANS.starter;
const trial = `Starter begins with a 30-day free trial. A card is required, and if you cancel before the trial ends you pay nothing.`;
const fastOrDaily = (fast: string, daily: string) => byCadence(fast, daily);

export const COMPETITORS: Competitor[] = [
  // ───────────────────────── UptimeRobot ─────────────────────────
  {
    slug: "uptimerobot-alternative",
    name: "UptimeRobot",
    title: "UptimeRobot Alternative: Websites With Punch Compared",
    description:
      "UptimeRobot alternative compared fairly: free plan, pricing, check intervals, SSL and domain expiry alerts and status pages. Last checked December 2026.",
    eyebrow: "UptimeRobot alternative",
    h1: "UptimeRobot alternative: how Websites With Punch compares",
    intro:
      "UptimeRobot is one of the most widely used uptime monitors, and its free plan is generous. Websites With Punch is smaller and more focused: uptime, SSL certificate expiry and domain expiry for each site on one dashboard, from the first paid plan. This page shows where they differ, including where UptimeRobot is the better choice.",
    summary: "A generous free plan and many monitor types, against expiry checks on every plan of ours.",
    hub: {
      free: "50 monitors, 5-minute checks",
      paid: "Solo from about $12/mo (billed yearly)",
      interval: "5 min free, down to 15 s on Scale",
      expiry: "SSL and domain on paid plans only",
    },
    rows: [
      { key: "free", them: "Yes: 50 monitors with 5-minute checks and no credit card. SSL and domain expiry monitoring are not part of the Free plan." },
      { key: "price", them: "Solo from about $12/mo billed yearly ($13 monthly) for 10 monitors, Team about $39/mo billed yearly for 100, Scale about $79/mo for 200. Prices vary by region." },
      { key: "interval", them: "5 minutes on Free, 60 seconds on Solo, 30 seconds on Team, 15 seconds on Scale." },
      { key: "ssl", them: "Paid plans only (Solo and up). Alerts 30, 14 and 7 days before expiry and on the day, or on days you choose." },
      { key: "domain", them: "Paid plans only (Solo and up). Alerts 30, 14 and 7 days before expiry and on the day." },
      { key: "status", them: "1 basic page on Free, 3 with custom design and your own domain on Solo, 100 on Team." },
      { key: "alerts", them: "Email on every plan. Discord, Google Chat, Pushover and others on Free; Slack, Telegram and Teams from Solo; webhook, Zapier and PagerDuty from Team. SMS and voice credits." },
      { key: "types", them: "HTTP, keyword, ping and port monitors on Free; API, UDP, DNS and heartbeat monitors on paid plans." },
    ],
    theyWin: [
      "A free plan: 50 monitors with 5-minute checks and no credit card. We don't offer a free plan to new accounts.",
      "More kinds of monitor: keyword, ping and port checks on Free, and API, UDP, DNS and heartbeat monitoring on paid plans.",
      "Faster intervals at the top: 30 seconds on Team and 15 seconds on Scale.",
      "SMS and voice call alerts, multi-location checks, a mobile app and an API for managing monitors.",
      "Status pages on your own domain from Solo, and many more of them on Team.",
    ],
    weWin: [
      "SSL certificate and domain expiry are part of every plan, including Starter at $5/month. On UptimeRobot they start on Solo.",
      "Each site shows its uptime, response time, SSL days left and domain days left together on one card, so renewals don't live in a separate list.",
      "An expiry calendar, a weekly report email and uptime badges are included, not add-ons.",
      `Pricing by number of sites: ${S.siteLimit} sites for $${S.price}/month, with ${fastOrDaily("every-minute checks on every paid plan", "a daily check on every paid plan")}.`,
    ],
    pickThem:
      "you want a free plan, many monitor types, 15 to 30 second checks, SMS or voice alerts, or a mobile app.",
    pickUs:
      "you look after a handful or a portfolio of websites and want uptime, SSL and domain renewals watched together at one simple per-site price.",
    extra: [
      {
        h: "A fair note on price",
        p: [
          "The plans aren't like for like. A UptimeRobot monitor and one of our sites are different units: a site here covers an uptime check, an SSL certificate and a domain together, while UptimeRobot counts monitors by type. If you only need basic uptime on many URLs, UptimeRobot's free plan is hard to beat. If you also need to be warned before a certificate or domain lapses, compare the paid plans on both sides.",
        ],
      },
    ],
    faqs: [
      { q: "Is Websites With Punch cheaper than UptimeRobot?", a: `Not always. UptimeRobot's Free plan costs nothing for 50 monitors with 5-minute checks. Among paid plans, Starter is $${S.price}/month for ${S.siteLimit} sites and UptimeRobot's Solo plan is listed from about $12/month billed yearly for 10 monitors. The plans include different things, so compare what you actually need.` },
      { q: "Does UptimeRobot monitor SSL and domain expiry?", a: "Yes, on paid plans. UptimeRobot's pricing page lists SSL monitoring and domain expiry monitoring from the Solo plan up, and does not include them in the Free plan." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
      { q: "Do you have a free plan like UptimeRobot?", a: "No. New accounts choose a paid plan and start with a 30-day free trial on Starter. If you need a free plan, UptimeRobot is a good choice." },
    ],
    sources: [
      { label: "UptimeRobot pricing", url: "https://uptimerobot.com/pricing/" },
      { label: "UptimeRobot pricing (machine-readable)", url: "https://uptimerobot.com/pricing.md" },
    ],
  },

  // ───────────────────────── Better Stack ─────────────────────────
  {
    slug: "better-stack-alternative",
    name: "Better Stack",
    title: "Better Stack vs Websites With Punch: Full Comparison",
    description:
      "Better Stack vs Websites With Punch compared fairly: free plan, pricing, intervals, SSL and domain expiry, status pages and alerts. Checked December 2026.",
    eyebrow: "Better Stack alternative",
    h1: "Better Stack vs Websites With Punch",
    intro:
      "Better Stack bundles uptime monitoring with incident management, on-call scheduling, status pages and a wider observability platform, aimed at engineering teams. Websites With Punch does one narrower job: it watches uptime, SSL and domain expiry for the sites you look after. Here is how they compare, and when Better Stack is clearly the better fit.",
    summary: "A full incident and on-call platform, against a simple monitor for site owners.",
    hub: {
      free: "10 monitors and heartbeats, 3-minute checks",
      paid: "$29/mo per responder (billed yearly)",
      interval: "3 min free, up to 30 s paid",
      expiry: "SSL and domain monitor types listed",
    },
    rows: [
      { key: "free", them: "Yes: 10 monitors and heartbeats, 1 status page, 3-minute checks and Slack and email alerts. Its pricing page describes the free tier as for personal use." },
      { key: "price", them: "10 monitors are included; 50 more cost $21/mo billed yearly ($25 monthly). A responder licence, with incident management, on-call, monitoring and status pages, is $29/mo billed yearly ($34 monthly)." },
      { key: "interval", them: "3 minutes on the free plan, up to 30 seconds on paid uptime monitoring." },
      { key: "ssl", them: "SSL monitoring is listed among its uptime monitor types. Check which plan includes it." },
      { key: "domain", them: "Domain (TLD) expiration monitoring is listed among its uptime monitor types. Check which plan includes it." },
      { key: "status", them: "1 status page included; extra public pages $12/mo billed yearly; custom subdomain and email subscribers." },
      { key: "alerts", them: "Email, Slack, Microsoft Teams, push, webhooks and Zapier, with unlimited SMS and phone call alerts on paid plans." },
      { key: "types", them: "HTTP and keyword, ping, TCP/UDP port, DNS, SMTP/IMAP/POP3, SSL, domain expiry, heartbeats and Playwright browser transactions." },
    ],
    theyWin: [
      "Incident management and on-call scheduling with escalations, phone calls and SMS, which we don't offer.",
      "Faster checks (30 seconds), multi-location and geo-specific checks, error screenshots and traceroute output.",
      "Far more monitor types, including browser (Playwright) transaction monitoring and TCP, DNS and mail server checks.",
      "A free plan with 10 monitors and heartbeats, and a wider platform for logs, metrics and error tracking if you grow into it.",
      "Status pages with custom subdomains and email subscribers.",
    ],
    weWin: [
      "Flat pricing by number of sites with no per-person licences: Starter is $5/month for 10 sites.",
      "Domain and SSL renewals are a first-class part of the dashboard, with a calendar of every renewal across your sites.",
      "A weekly report email and uptime badges for client sites, without setting up an incident workflow.",
      "Nothing to configure beyond adding a domain: it's built for site owners and small agencies, not on-call teams.",
    ],
    pickThem:
      "you run production services and need on-call, escalations, phone alerts, transaction monitoring or logs in the same place.",
    pickUs:
      "you mainly want to be told a site is down or a certificate or domain is about to lapse, without running an incident process.",
    faqs: [
      { q: "Is Better Stack free?", a: "Better Stack has a free plan with 10 monitors and heartbeats, 1 status page and 3-minute checks, which its pricing page describes as free for personal use. Paid features such as faster checks and phone alerts are on paid plans." },
      { q: "Does Websites With Punch replace Better Stack's incident management?", a: "No. We send email, Slack, Discord, Telegram and webhook alerts, but we have no on-call schedules, escalations, SMS or phone calls. If you need those, Better Stack is a better fit." },
      { q: "Which is simpler for monitoring client websites?", a: "Websites With Punch is built for that one job: add a domain and see uptime, SSL days left and domain days left on one card, with a weekly report and renewal calendar. Better Stack can do far more, with more to set up." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "Better Stack pricing", url: "https://betterstack.com/pricing" },
      { label: "Better Stack uptime monitoring", url: "https://betterstack.com/uptime" },
    ],
  },

  // ───────────────────────── Pingdom ─────────────────────────
  {
    slug: "pingdom-alternative",
    name: "Pingdom",
    title: "Pingdom Alternative: Websites With Punch Compared",
    description:
      "Pingdom alternative compared fairly: pricing model, check interval, SSL and domain expiry monitoring, status pages and alerts. Checked December 2026.",
    eyebrow: "Pingdom alternative",
    h1: "Pingdom alternative: how Websites With Punch compares",
    intro:
      "Pingdom is a long-established monitoring service with transaction checks, page speed and real user monitoring. It prices by a slider of checks rather than named plans. Websites With Punch is a lighter option for people who mainly need uptime, SSL and domain expiry on their own sites. Here is a fair comparison.",
    summary: "A mature suite with transaction checks and RUM, against a lighter monitor with fixed prices.",
    hub: {
      free: "No free plan listed; free trial",
      paid: "Slider by checks, from about $18/mo",
      interval: "Check interval slider, 1 minute recommended",
      expiry: "SSL on HTTPS checks; domain not listed",
    },
    rows: [
      { key: "free", them: "No free plan is listed on its pricing page. It offers a free trial that includes Synthetic Monitoring and Real User Monitoring." },
      { key: "price", them: "No named plans: you pick a quantity on a slider. The entry step reported on its calculator is about $18/mo ($16.50/mo billed yearly) for 10 uptime checks, 1 advanced check and 50 SMS alerts. Confirm the current figure on its calculator." },
      { key: "interval", them: "You set a check interval per check with a slider, and Pingdom's documentation recommends 1 minute." },
      { key: "ssl", them: "Built into HTTPS uptime checks on all plans, with a configurable number of days before expiry. The check turns DOWN from that day, so Pingdom suggests a separate check just for expiry." },
      { key: "domain", them: "Not listed in the Pingdom pages and documentation we reviewed." },
      { key: "status", them: "Public status pages and reports are included in all plans." },
      { key: "alerts", them: "Email, SMS, push notifications, webhooks and app integrations, with a second check before alerting and delayed or repeated alerts." },
      { key: "types", them: "Uptime checks from 100+ servers worldwide, plus transaction monitoring, page speed monitoring and real user monitoring." },
    ],
    theyWin: [
      "Transaction monitoring that runs multi-step browser journeys, plus page speed monitoring and real user monitoring.",
      "Checks from more than 100 servers in regions across the world, with root cause analysis for each incident.",
      "SMS and push alerts, and unlimited users on Synthetic Monitoring.",
      "A long track record and a mature product.",
    ],
    weWin: [
      `Fixed, published prices: Starter is $${S.price}/month for ${S.siteLimit} sites, Pro $12 for 30, Business $24 for 100.`,
      "SSL and domain expiry are tracked as part of every site, with emails 30, 7 and 1 day ahead and a renewal calendar. We don't need a separate check for expiry.",
      "A weekly report and uptime badges are included.",
      `A 30-day free trial on Starter, with ${fastOrDaily("every-minute checks on every paid plan", "a daily check on every paid plan")}.`,
    ],
    pickThem:
      "you need browser transaction checks, page speed or real user monitoring, SMS alerts or checks from many regions.",
    pickUs:
      "you mainly want fixed prices and one dashboard for the uptime, SSL certificates and domain renewals of your own or your clients' sites.",
    faqs: [
      { q: "How is Pingdom priced?", a: "Pingdom has no named plans. You choose a quantity of uptime checks (and, separately, real user monitoring pageviews) on a slider, so the price depends on how many checks you buy. Third-party reviews of its calculator report an entry step of about $18 a month, so confirm the current price on pingdom.com." },
      { q: "Does Pingdom monitor SSL certificates?", a: "Yes. Pingdom's documentation says certificate monitoring is available on all plans for HTTPS uptime checks, with a number of days before expiry you can set. Because the check goes DOWN from that day, it suggests a separate check for expiry." },
      { q: "Does Websites With Punch have transaction or page speed monitoring?", a: "No. We check that each site answers, how fast it responds, and when its SSL certificate and domain expire. For multi-step browser checks, page speed or real user monitoring, Pingdom is the better fit." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "Pingdom pricing", url: "https://www.pingdom.com/pricing/" },
      { label: "Pingdom uptime monitoring", url: "https://www.pingdom.com/product/uptime-monitoring/" },
      { label: "Pingdom: certificate monitoring in uptime checks", url: "https://documentation.solarwinds.com/en/success_center/pingdom/content/topics/certificate-monitoring-in-uptime-checks.htm" },
      { label: "Pingdom: set up an uptime (HTTP) check", url: "https://documentation.solarwinds.com/en/success_center/pingdom/content/topics/how-to-set-up-a-http-s-check.htm" },
      { label: "Third-party read of Pingdom's price calculator (Hyperping, Sep 2026)", url: "https://hyperping.com/blog/pingdom-pricing" },
    ],
  },

  // ───────────────────────── StatusCake ─────────────────────────
  {
    slug: "statuscake-alternative",
    name: "StatusCake",
    title: "StatusCake Alternative: Websites With Punch Compared",
    description:
      "StatusCake alternative compared fairly: free plan, pricing, test intervals, SSL and domain monitors, status pages and alerts. Checked December 2026.",
    eyebrow: "StatusCake alternative",
    h1: "StatusCake alternative: how Websites With Punch compares",
    intro:
      "StatusCake offers uptime, page speed, domain, SSL and server monitoring, with a free plan and a no-card trial of its paid plans. Websites With Punch covers uptime, SSL and domain expiry for each site at a simple per-site price. This page sets them side by side and says where StatusCake is stronger.",
    summary: "A free plan plus page speed and server tests, against SSL and domain checks on every site we monitor.",
    hub: {
      free: "10 uptime monitors, 5-minute tests",
      paid: "Superior about $20/mo (billed yearly)",
      interval: "5 min free, 1 min Superior, 30 s Business",
      expiry: "1 SSL and 1 domain monitor free",
    },
    rows: [
      { key: "free", them: "Yes: 10 uptime monitors with 5-minute tests, 1 page speed monitor, 1 domain monitor and 1 SSL monitor. Paid plans have a 7-day free trial with no card." },
      { key: "price", them: "Superior $20.41/mo billed yearly ($24.49 monthly) for 100 uptime monitors. Business $66.66/mo billed yearly ($79.99 monthly) for 300." },
      { key: "interval", them: "Uptime tests every 5 minutes on Free, 1 minute on Superior, 30 seconds on Business. SSL tests every 24 hours on Free; domain tests every 7 days." },
      { key: "ssl", them: "1 SSL monitor on Free, 50 on Superior, 100 on Business, with expiry alerts." },
      { key: "domain", them: "1 domain monitor on Free, 50 on Superior, 120 on Business, with expiration alerts." },
      { key: "status", them: "StatusCake Pages gives you a public status dashboard. We couldn't confirm per-plan page limits on its pricing page." },
      { key: "alerts", them: "Email and 15+ third-party integrations (its pricing table shows what each plan includes). Free SMS credits each month on paid plans: 75 on Superior, 400 on Business." },
      { key: "types", them: "HTTP, HEAD, TCP, DNS, SMTP, SSH, ping and push uptime tests from 30+ countries, plus page speed and server monitoring." },
    ],
    theyWin: [
      "A free plan with 10 uptime monitors, which we don't offer to new accounts.",
      "More test types (TCP, DNS, SMTP, SSH, ping and push), page speed monitoring and Linux server monitoring.",
      "30-second tests on Business and checks from 30+ countries.",
      "SMS credits included on paid plans, and a no-card 7-day trial of paid plans.",
    ],
    weWin: [
      `SSL and domain expiry for every site on every plan: on StatusCake's Free plan you get 1 SSL and 1 domain monitor, and 50 of each from about $20/month.`,
      `Per-site pricing: ${S.siteLimit} sites with uptime, SSL and domain for $${S.price}/month.`,
      "A renewal calendar, weekly report email and uptime badges included.",
      byCadence(
        "Uptime is checked every minute on every paid plan, and a failure is confirmed from a second location before we email you.",
        "Uptime is checked once a day, with a recheck whenever you ask.",
      ),
    ],
    pickThem:
      "you want a free plan, more test types, page speed or server monitoring, or SMS credits.",
    pickUs:
      "you want every site you look after to have uptime, SSL and domain expiry watched without counting monitors per type.",
    faqs: [
      { q: "Does StatusCake have a free plan?", a: "Yes. StatusCake's Free plan includes 10 uptime monitors with 5-minute tests, 1 page speed monitor, 1 domain monitor and 1 SSL monitor." },
      { q: "How do SSL and domain monitors differ on StatusCake and Websites With Punch?", a: "On StatusCake, SSL and domain tests are separate monitors with their own limits: 1 each on Free and 50 each on Superior. On Websites With Punch every site you add has uptime, SSL and domain expiry checked together, up to your plan's site limit." },
      { q: "Does Websites With Punch have SMS alerts or server monitoring?", a: "No. We send email, Slack, Discord, Telegram and webhook alerts, and we don't monitor server CPU, RAM or disk. StatusCake offers SMS credits on paid plans and server monitoring." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "StatusCake pricing", url: "https://www.statuscake.com/pricing/" },
      { label: "StatusCake features", url: "https://www.statuscake.com/features/" },
    ],
  },

  // ───────────────────────── HetrixTools ─────────────────────────
  {
    slug: "hetrixtools-alternative",
    name: "HetrixTools",
    title: "HetrixTools Alternative: Websites With Punch Compared",
    description:
      "HetrixTools alternative compared fairly: free plan, pricing, check interval, SSL and domain expiry, status pages and alerts. Checked December 2026.",
    eyebrow: "HetrixTools alternative",
    h1: "HetrixTools alternative: how Websites With Punch compares",
    intro:
      "HetrixTools includes one-minute checks, SSL and domain expiry monitoring and public status pages on every plan, including its free one. That is a strong offer, and we say so plainly. Websites With Punch is built around a per-site dashboard for owners and small agencies. This page shows the differences and who each suits.",
    summary: "A strong free plan with one-minute checks, against a per-site dashboard with a renewal calendar.",
    hub: {
      free: "15 monitors, 1-minute checks",
      paid: "Professional $9.95/mo",
      interval: "1 minute on every plan",
      expiry: "SSL and domain, every plan",
    },
    rows: [
      { key: "free", them: "Yes, free for life: 15 uptime monitors, 15 server monitors and 4 of 12 locations. You need to log in at least every 90 days." },
      { key: "price", them: "Professional $9.95/mo ($99.95/yr) for 30 monitors, Business $19.95/mo for 60, Enterprise $49.95/mo for 200." },
      { key: "interval", them: "Every minute on every plan, including Free." },
      { key: "ssl", them: "SSL validity and expiration monitoring included on every plan." },
      { key: "domain", them: "Domain expiration monitoring and nameserver change detection included on every plan." },
      { key: "status", them: "Public status pages and reports included on every plan, with white-label options." },
      { key: "alerts", them: "Email, phone calls, SMS (monthly allowance on paid plans), Telegram, Slack, Discord, Microsoft Teams, PagerDuty, webhooks and more." },
      { key: "types", them: "Website and server monitoring from up to 12 locations, with network diagnostics, plus a separate blacklist monitor." },
    ],
    theyWin: [
      "A free plan with 15 uptime monitors, one-minute checks, and SSL and domain expiry included.",
      "Checks from up to 12 locations, server monitoring and blacklist monitoring.",
      "Phone call and SMS alerts and 20+ alert channels.",
      "Lower prices per monitor: 30 uptime monitors for $9.95/month, against $12/month for 30 sites on our Pro plan.",
    ],
    weWin: [
      "Every site is one card with uptime, SSL days left and domain days left side by side, plus an expiry calendar across all your sites.",
      "A weekly report email and uptime badges you can embed on client sites, included.",
      "No inactivity rule: paid plans don't depend on logging in every 90 days.",
      "A simple per-site plan structure with a 30-day trial, instead of counting monitors, servers and locations.",
    ],
    pickThem:
      "you want the most free monitoring, one-minute checks on a free plan, many locations, phone or SMS alerts or server monitoring.",
    pickUs:
      "you prefer one site-focused dashboard with a renewal calendar and weekly reports, and you're happy to pay a small monthly price for it.",
    faqs: [
      { q: "Is HetrixTools really free?", a: "HetrixTools lists a free plan for life with 15 uptime monitors, 15 server monitors and 4 of 12 locations. The condition on its pricing page is that you log in to the dashboard at least once every 90 days." },
      { q: "Does HetrixTools monitor SSL and domain expiry?", a: "Yes. Its pricing page lists SSL authenticity and expiration monitoring and domain expiration monitoring as included on every plan, including Free." },
      { q: "Why would I choose Websites With Punch over HetrixTools?", a: "If you want a per-site dashboard with an expiry calendar, a weekly report email and uptime badges, and you don't need a free plan, phone alerts or many locations. If any of those matter, HetrixTools is the stronger choice." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "HetrixTools uptime monitor pricing", url: "https://hetrixtools.com/pricing/uptime-monitor/" },
    ],
  },

  // ───────────────────────── Freshping ─────────────────────────
  {
    slug: "freshping-alternative",
    name: "Freshping",
    title: "Freshping Alternative After the Shutdown (2026)",
    description:
      "Freshping shut down in March 2026. What to look for in a replacement, and where Websites With Punch fits, including what it lacks. Checked December 2026.",
    eyebrow: "Freshping alternative",
    h1: "Freshping is gone: what to use instead",
    intro:
      "Freshworks has discontinued Freshping, so if you relied on its free uptime checks you need a replacement. Websites With Punch is one option, but it has no free plan, so this page is upfront about who it suits and who should look at the free options first.",
    summary: "Freshping has been discontinued. A checklist for picking a replacement, and where we fit.",
    hub: {
      free: "Discontinued March 2026",
      paid: "Not available",
      interval: "Not available",
      expiry: "Not available",
    },
    rows: [],
    checklist: [
      { label: "Do you need a free plan?", us: "We don't have one for new accounts. If free is a must, look at UptimeRobot (50 monitors, 5-minute checks) or HetrixTools (15 monitors, 1-minute checks)." },
      { label: "How fast should checks be?", us: fastOrDaily("Every minute on every paid plan, confirmed from a second location before we email you.", "Once a day, plus on-demand rechecks. Faster checks aren't on yet, so if you need minute-level alerts today, pick a tool that has them.") },
      { label: "Do you care about SSL and domain expiry?", us: "Yes, on every plan: daily checks and emails 30, 7 and 1 day before expiry, plus a renewal calendar." },
      { label: "Do you need a status page?", us: "A public status page on a websiteswithpunch.com address with 90 days of daily uptime. No custom domain yet." },
      { label: "Which alert channels?", us: "Email, plus Slack, Discord, Telegram or webhooks. No SMS or phone calls." },
      { label: "How much will it cost?", us: `Starter is $${S.price}/month ($${S.price * 10}/year) for ${S.siteLimit} sites after a 30-day free trial (card required).` },
    ],
    theyWin: [
      "Freshping is no longer available, so there is nothing to compare feature by feature: free accounts were disabled on 6 March 2026.",
      "Free alternatives exist. If your priority is paying nothing, UptimeRobot and HetrixTools both list free plans, and Uptime Kuma is free if you host it yourself.",
    ],
    weWin: [
      "A hosted, maintained service with uptime, SSL and domain expiry for each site on one dashboard.",
      "Setup in minutes: add a domain and the first check runs straight away.",
      "A weekly report, expiry calendar and uptime badges for the sites you look after.",
    ],
    pickThem:
      "you can only use a free plan. Start with UptimeRobot or HetrixTools, or self-host Uptime Kuma.",
    pickUs:
      "you're happy to pay a small monthly price for hosted monitoring of your sites, with SSL and domain expiry included.",
    extra: [
      {
        h: "What happened to Freshping",
        p: [
          "According to Freshworks' own deprecation FAQ, Freshping free plan accounts were disabled on 6 March 2026, and paid subscriptions due to renew on or after that date were not processed. Free-plan users could export data until 4 June 2026, and data is deleted 90 days after an account is disabled.",
          "Freshworks doesn't name a replacement product. There is no automatic import, so moving over means adding your URLs to a new tool.",
        ],
      },
      {
        h: "Moving your sites over",
        p: [
          "List the URLs you were monitoring, create an account, and add each site as a domain. Each one gets an immediate first check, and SSL and domain expiry are read at the same time. Then connect the alert channels you want, such as email, Slack, Discord or Telegram.",
        ],
      },
    ],
    faqs: [
      { q: "Is Freshping shutting down?", a: "Yes. Freshworks' deprecation FAQ says free plan accounts were disabled on 6 March 2026 and that subscriptions renewing on or after that date weren't processed." },
      { q: "Can I still export my Freshping data?", a: "Freshworks' FAQ gave free-plan users until 4 June 2026 to export. Paid plans can export until 90 days after the subscription end date. Data is deleted 90 days after an account is disabled." },
      { q: "Is there a free Freshping replacement?", a: "Yes, but not from us. UptimeRobot and HetrixTools list free plans, and Uptime Kuma is free to self-host. Websites With Punch is paid, with a 30-day free trial on Starter." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "Freshworks: Freshping deprecation FAQ", url: "https://support.freshping.io/support/solutions/articles/50000011808-freshping-deprecation-frequently-asked-questions" },
      { label: "UptimeRobot pricing", url: "https://uptimerobot.com/pricing/" },
      { label: "HetrixTools uptime monitor pricing", url: "https://hetrixtools.com/pricing/uptime-monitor/" },
    ],
  },

  // ───────────────────────── Uptime Kuma ─────────────────────────
  {
    slug: "uptime-kuma-alternative",
    name: "Uptime Kuma",
    title: "Uptime Kuma Alternative: Hosted Monitoring Compared",
    description:
      "Uptime Kuma alternative compared fairly: self-hosted vs hosted. Check intervals, SSL and domain expiry, status pages and alerts. Checked December 2026.",
    eyebrow: "Uptime Kuma alternative",
    h1: "Uptime Kuma alternative: self-hosted vs hosted",
    intro:
      "Uptime Kuma is a popular open source monitor you run on your own server. It's free to use, flexible and well loved. Websites With Punch is a hosted service, so there is nothing to install or patch. This page compares the two honestly, because for many people self-hosting is the right call.",
    summary: "Free, flexible and self-hosted, against hosted monitoring with nothing to run yourself.",
    hub: {
      free: "Free and open source (MIT)",
      paid: "No plans: you pay for hosting",
      interval: "20-second intervals",
      expiry: "Certificate info listed",
    },
    rows: [
      { key: "free", them: "The software is free and open source (MIT licence). You pay for the server or container you run it on, and spend your own time on setup and updates." },
      { key: "price", them: "No plans or tiers. Cost is whatever hosting you choose." },
      { key: "interval", them: "20-second intervals." },
      { key: "ssl", them: "Certificate info is listed among its features." },
      { key: "domain", them: "Domain expiry monitoring isn't listed in its README feature list." },
      { key: "status", them: "Multiple status pages, which you can map to specific domains." },
      { key: "alerts", them: "Telegram, Discord, Gotify, Slack, Pushover, email (SMTP) and 90+ notification services." },
      { key: "types", them: "HTTP(s), TCP, keyword, JSON query, WebSocket, ping, DNS record, push, Steam game server and Docker container monitors." },
    ],
    theyWin: [
      "It's free software with no monitor limits set by a plan, and you control your data.",
      "20-second intervals, many monitor types (TCP, DNS, ping, Docker and more) and 90+ notification services.",
      "Status pages you can map to your own domains.",
      "Open source, so you can inspect and change it.",
    ],
    weWin: [
      "Nothing to host, patch, back up or secure: we run the checks from our own infrastructure.",
      "Monitoring that lives outside your own servers, so it can still alert when your server or network is the problem. A monitor hosted on the same machine or network it watches can't.",
      "SSL and domain expiry on every plan, with a renewal calendar across your sites, a weekly report and uptime badges.",
      `A 30-day free trial, then $${S.price}/month for ${S.siteLimit} sites.`,
    ],
    pickThem:
      "you're comfortable running a server, want no recurring plan cost, and need many monitor types or 20-second checks.",
    pickUs:
      "you'd rather pay a small monthly price than maintain a monitoring server, and you want SSL and domain expiry watched without extra setup.",
    faqs: [
      { q: "Is Uptime Kuma free?", a: "Yes. Uptime Kuma is open source under the MIT licence. The software costs nothing, but you need somewhere to run it, and you handle updates, backups and security yourself." },
      { q: "Does Uptime Kuma monitor domain expiry?", a: "Its README feature list mentions certificate info and many monitor types, but doesn't list domain expiry monitoring. Check its current documentation if that matters to you." },
      { q: "Why use a hosted monitor instead of Uptime Kuma?", a: "A hosted monitor runs outside your own infrastructure and needs no maintenance. If your server or network goes down, a monitor running there can't tell you, while an external one can. The trade-off is a monthly price." },
      { q: "Can I try Websites With Punch before paying?", a: trial },
    ],
    sources: [
      { label: "Uptime Kuma on GitHub (README)", url: "https://github.com/louislam/uptime-kuma" },
      { label: "Uptime Kuma licence (MIT)", url: "https://github.com/louislam/uptime-kuma/blob/master/LICENSE" },
    ],
  },
];

export const getCompetitor = (slug: string) => COMPETITORS.find((c) => c.slug === slug);
