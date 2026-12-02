import type { ArticleSection, Faq } from "@/components/seo/types";
import { CAT_A, type CatCopy } from "./cats-a";
import { CAT_B } from "./cats-b";
import type { DownSite } from "./index";
import type { SiteCat } from "./sites";
import { byCadence, UPTIME_EVERY } from "@/lib/monitor/config";

const CAT = { ...CAT_A, ...CAT_B } as Record<SiteCat, CatCopy>;

/** "Is {name} Down Right Now? Live Status Check": 60 characters or less; a very long name is cut at a word. */
function siteTitle(name: string): string {
  const build = (n: string) => `Is ${n} Down Right Now? Live Status Check`;
  const full = build(name);
  return full.length <= 60 ? full : build(shortName(name, 60 - build("").length));
}

/** A very long name is cut at a word (or mid-word if it has none) and ends in an ellipsis, at most `max` characters. */
function shortName(name: string, max: number): string {
  if (name.length <= max) return name;
  const room = max - 1;
  const cut = name.slice(0, room).replace(/\s+\S*$/, "").trim();
  return `${cut || name.slice(0, room)}…`;
}

/**
 * 130–155 characters: a live check, the response time and downtime alerts for your own sites.
 * Picks the longest variant that fits, so a long name or host falls back to a shorter sentence.
 */
function siteDescription(name: string, host: string, shorten = false): string {
  if (shorten) name = shortName(name, 24);
  // Checks are daily until fast checks ship, so "instant" alerts are only promised once they are live.
  const alerts = byCadence("instant downtime alerts", "downtime email alerts");
  const variants = [
    `Is ${name} (${host}) down right now? Live check from our server: HTTP status and response time. Get ${alerts} for your own sites.`,
    `Is ${name} (${host}) down right now? Live check with HTTP status and response time, plus ${alerts} for your own sites.`,
    `Is ${name} down right now? Live check of ${host} with HTTP status and response time. Get ${alerts} for your own sites.`,
    `Is ${name} down right now? Live check with HTTP status and response time. Get ${alerts} for your own sites too.`,
    `Is ${name} down right now? Live check of ${host}: HTTP status and response time, plus ${alerts} for your own sites.`,
    `Is ${name} down? Live check of ${host} with HTTP status and response time. Get ${alerts} for your own sites.`,
    `Is ${name} down? Live status check with response time. Get ${alerts} for your own sites with Websites With Punch.`,
    `Is ${name} down? Live status check with HTTP status and response time. Get ${alerts} for your own sites too.`,
  ];
  const fit = variants.filter((d) => d.length >= 130 && d.length <= 155);
  if (!fit.length) {
    if (!shorten) return siteDescription(name, host, true);
    throw new Error(`No 130–155 character description for ${name} (${host})`);
  }
  return fit.reduce((best, d) => (d.length > best.length ? d : best));
}

/** Unique-enough copy for one site, built from its name, host and category. No invented outage data. */
export function siteCopy(site: DownSite) {
  const { name, host, cat, catLabel, statusUrl } = site;
  const c = CAT[cat];
  const statusLine = statusUrl
    ? `If ${name} publishes a status page, you can also read it at [${host} status](${statusUrl}). That's the company describing its own systems, which this checker cannot see inside.`
    : `Some companies publish an official status page. If ${name} has one, prefer that for component-level detail. We don't rely on unofficial outage trackers.`;
  const sections: ArticleSection[] = [
    {
      h: `Is ${name} down, or is it just you?`,
      p: [
        `This page requests ${host} from our server, not from your phone or office network. If we can load it and you can't, the problem is usually on your side: DNS, Wi-Fi, a VPN, a browser extension or a cached error. If we can't load it either, ${name} is likely failing for other people too. One location can't prove a worldwide outage, and we don't invent user reports or a live incident map.`,
        c.justYou,
      ],
    },
    {
      h: `What to try if ${name} looks down`,
      steps: c.ifDown,
      p: [c.extra, statusLine],
    },
    {
      h: "How this check works",
      p: [
        `We load the homepage of ${host} over HTTPS when you open this page, follow a few redirects, and show the HTTP status code and response time. 2xx and 3xx answers count as up. The result is cached for about a minute. You can run it again with Check again. For any other address, use the [website down checker](/tools/website-down-checker). If a site loads but shows a security warning, read its certificate with the [SSL checker](/tools/ssl-checker); to see when a domain renews, use the [domain expiry checker](/tools/domain-expiry-checker).`,
        `If you look after your own site, you can [monitor it ${byCadence("around the clock", "daily")} free for 30 days](/signup?plan=starter) — uptime, SSL and domain expiry on one dashboard, with email alerts when a check finds it down. Then $5/month for 10 sites; see the [monitoring features](/features) and [pricing](/pricing).`,
      ],
    },
  ];
  const faqs: Faq[] = [
    {
      q: `How do I check if ${name} is down?`,
      a: `We request ${host} from our server when you open this page and show whether it answered, the status code and the response time. You can run it again with Check again. You don't need an account.`,
    },
    {
      q: `Why does ${name} work for me but show as down here, or the other way round?`,
      a: `Your app or browser may be using a cached page or an old DNS answer, or ${name} may block some data-centre traffic. Equally, the site can be reachable from our server and still blocked on your network or in the official app.`,
    },
    {
      q: `Does this show live user reports for ${name}?`,
      a: "No. We only show the result of one request from our server when you open this page. We don't publish visitor counts, outage maps or crowdsourced reports.",
    },
    {
      q: `Can I get an alert if my own site goes down, like this ${catLabel.toLowerCase()} check?`,
      a: byCadence(
        `Yes. Add your site to Websites With Punch and we check its uptime ${UPTIME_EVERY}, confirm a failure from a second location, and email you if it's down and again when it's back. SSL and domain expiry are checked daily. Plans start at $5/month for 10 sites, with a 30-day free trial.`,
        "Yes. Add your site to Websites With Punch and we check it once a day, with on-demand rechecks and optional auto refresh while the dashboard is open. We email you if a check finds it down, and again when it's back. Plans start at $5/month for 10 sites, with a 30-day free trial.",
      ),
    },
  ];
  return {
    title: siteTitle(name),
    description: siteDescription(name, host),
    h1: `Is ${name} down?`,
    intro: `Check whether ${name} is down for everyone or just for you. We'll request ${host} from our server and show the status code and response time. Free, no signup — and we don't invent live outage counts.`,
    sections,
    faqs,
    cta: `Want this kind of check on your own website, ${byCadence("every few minutes", "every day")}? Add it to Websites With Punch. We record uptime, SSL and domain expiry, and email you if a check finds it down. From $5/month for 10 sites, with a 30-day free trial.`,
  };
}
