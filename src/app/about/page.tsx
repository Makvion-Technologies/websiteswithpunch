import Link from "next/link";
import { MonitorsPanel } from "@/components/buyer/panels";
import { previewSites } from "@/components/marketing/preview-data";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { SoftCta } from "@/components/seo/SoftCta";
import { SUPPORT_EMAIL } from "@/components/legal/LegalPage";
import { contactHref } from "@/lib/contact";
import { PLANS } from "@/lib/plans";
import { pageMeta } from "@/lib/seo-meta";
import { SITE_ALT_NAMES, SITE_NAME, SITE_URL } from "@/lib/site-config";

const PATH = "/about";
const TITLE = "About Websites With Punch: Uptime, SSL & Domain Monitoring";
const DESCRIPTION =
  "What Websites With Punch does, who it's for and how it works. Uptime, SSL and domain expiry monitoring, a product of Makvion Technologies LLP, based in India.";

export const metadata = pageMeta({ path: PATH, title: TITLE, description: DESCRIPTION, og: "about" });
export const dynamic = "force-static";

const H2 = "font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]";
const BODY = "text-base leading-relaxed text-muted";
const TEXT_LINK =
  "font-medium text-ink underline decoration-rule underline-offset-4 transition-colors hover:decoration-ink";

const HERO_FACTS = [
  "Uptime and response time",
  "SSL certificate expiry",
  "Domain expiry",
  "Email, Slack, Discord and Telegram alerts",
];

const CHECKS = [
  {
    name: "Uptime",
    href: "/uptime-monitoring",
    body: "Each site you add is requested on a schedule, as often as every minute on paid plans. The check records whether the site is up or down, the HTTP status code and the response time. A failed check is retried and confirmed from a second location before it counts as an outage, so a single blip doesn't wake you up.",
  },
  {
    name: "SSL certificate expiry",
    href: "/ssl-certificate-monitoring",
    body: "Once a day, the live certificate on each site is read and the days left are shown on the dashboard. The count turns amber at 30 days and red at 7, and you get a reminder 30, 7 and 1 day before the certificate expires.",
  },
  {
    name: "Domain expiry",
    href: "/domain-expiry-monitoring",
    body: "Once a day, the expiry date of each site's domain is looked up over RDAP, with a WHOIS fallback. You see the days left, with the same amber and red thresholds, and reminders before renewal. Some country-code registries don't publish expiry dates, so this check is best effort.",
  },
];

const AUDIENCES = [
  {
    who: "Freelancers",
    title: "Hear about it before your clients do",
    body: "If you build and maintain sites for clients, you can keep every one of them on one list and get an alert when a site goes down or a certificate or domain is close to expiring.",
    href: "/for-freelancers",
    link: "Monitoring for freelancers",
  },
  {
    who: "Agencies",
    title: "Every client site in one view",
    body: "Agencies looking after many client sites can see status, response time, SSL days and domain days side by side, and share a public status page with a client.",
    href: "/for-agencies",
    link: "Monitoring for web agencies",
  },
  {
    who: "Site owners",
    title: "WordPress sites, Shopify stores and small businesses",
    body: "If you run your own website or store, you can watch its uptime and renewals without installing a plugin, and get a weekly report by email.",
    href: "/wordpress-monitoring",
    link: "WordPress monitoring",
  },
];

const STEPS = [
  {
    title: "Add your sites",
    body: "Create an account and add each website by its URL. There is nothing to install on the site itself.",
  },
  {
    title: "Checks run on a schedule",
    body: "Uptime is checked as often as every minute on paid plans, and SSL and domain expiry are checked once a day. You can also recheck any site from its page.",
  },
  {
    title: "Get told, and see the history",
    body: "When a confirmed check finds a site down, or an expiry is 30, 7 or 1 day away, you get an email, and the same alert can go to Slack, Discord, Telegram or a webhook. Up to 90 days of checks stay on each site's page.",
  },
];

const COMPANY = [
  { label: "Product", value: SITE_NAME },
  { label: "Operated by", value: "Makvion Technologies LLP" },
  { label: "LLPIN", value: "ACX-9309" },
  { label: "Based in", value: "India" },
  { label: "Email", value: SUPPORT_EMAIL },
];

// Kept local so the Organization description says what the product is without plan prices.
const SITE_DESCRIPTION_SHORT =
  "Website monitoring for uptime, SSL certificate expiry and domain expiry, with alerts, status pages and a weekly report.";

const url = SITE_URL + PATH;
const aboutPage = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": url + "#webpage",
  url,
  name: TITLE,
  description: DESCRIPTION,
  inLanguage: "en",
  isPartOf: { "@id": SITE_URL + "/#website" },
  publisher: { "@id": SITE_URL + "/#organization" },
  about: { "@id": SITE_URL + "/#organization" },
  mainEntity: { "@id": SITE_URL + "/#organization" },
};
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": SITE_URL + "/#organization",
  name: SITE_NAME,
  alternateName: SITE_ALT_NAMES,
  url: SITE_URL,
  logo: SITE_URL + "/icon-512.png",
  email: SUPPORT_EMAIL,
  description: SITE_DESCRIPTION_SHORT,
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: SUPPORT_EMAIL,
    url: SITE_URL + "/contact",
  },
  parentOrganization: {
    "@type": "Organization",
    name: "Makvion Technologies LLP",
    url: "https://makvion.com",
    address: { "@type": "PostalAddress", addressCountry: "IN" },
    identifier: { "@type": "PropertyValue", propertyID: "LLPIN", value: "ACX-9309" },
  },
};

export default function AboutPage() {
  return (
    <div>
      <JsonLd data={aboutPage} />
      <JsonLd data={organization} />

      <section className="border-b border-rule bg-bg">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
          <Breadcrumbs items={[{ name: "About", href: PATH }]} />
          <div className="mt-10 grid min-w-0 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
            <div className="min-w-0">
              <p className="label-caps text-accent">About</p>
              <h1 className="mt-4 font-display text-[2.3rem] font-medium leading-[1.04] tracking-[-0.035em] text-ink sm:text-[3.25rem] lg:text-[2.85rem]">
                Website monitoring that tells you <span className="text-accent">before</span> your customers do
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                {SITE_NAME} watches the websites you look after for downtime, SSL certificate expiry and
                domain expiry, and shows all three on one dashboard. When something needs your attention,
                you get an alert.
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
                {HERO_FACTS.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span aria-hidden className="h-1.5 w-1.5 bg-accent" />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="inline-flex items-center bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover">
                  Start free trial
                </Link>
                <Link href="/features" className="inline-flex items-center border border-rule px-5 py-3 text-sm font-medium text-ink hover:bg-surface">
                  See all features
                </Link>
              </div>
            </div>
            <div className="min-w-0">
              <MonitorsPanel
                sites={previewSites}
                plan="Pro"
                active={4}
                limit={PLANS.pro.siteLimit}
                label="Example Websites With Punch dashboard: monitored sites with up/down status, response time, SSL days and domain days left."
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-rule bg-bg" aria-labelledby="what-title">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="label-caps !text-accent">What it is</p>
            <h2 id="what-title" className={"mt-3 " + H2}>
              Three checks for every website, on one dashboard
            </h2>
            <p className={"mt-4 " + BODY}>
              Most website problems that cost you visitors are easy to miss until someone tells you.{" "}
              {SITE_NAME} keeps watch on the three that matter most for keeping a site reachable and
              trusted.
            </p>
          </div>
          <dl className="min-w-0 border-t border-rule">
            {CHECKS.map((c) => (
              <div key={c.name} className="border-b border-rule py-6">
                <dt className="font-display text-lg font-medium text-ink">
                  <Link href={c.href} className="hover:text-accent">
                    {c.name} →
                  </Link>
                </dt>
                <dd className={"mt-2 " + BODY}>{c.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-b border-rule bg-bg" aria-labelledby="why-title">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div className="min-w-0">
              <p className="label-caps !text-accent">Why it was built</p>
              <h2 id="why-title" className={"mt-3 " + H2}>
                Downtime and missed renewals usually show up too late
              </h2>
            </div>
            <div className={"min-w-0 space-y-5 " + BODY}>
              <p>
                A site can go down in the middle of the night. An SSL certificate can expire and greet
                visitors with a browser warning. A domain can lapse quietly and take the website and its
                email down with it. In each case, the person responsible often finds out from a customer
                or a client.
              </p>
              <p>
                {SITE_NAME} was built to close that gap. Instead of checking sites by hand or keeping
                renewal dates in a spreadsheet, you add your websites once and let the checks run. Uptime,
                SSL and domain expiry sit side by side, so you can see what needs attention today and what
                is coming up in the next few weeks.
              </p>
              <p>
                It is also kept simple on purpose: plans are priced by the number of sites, not by the
                number of people on your team, and every plan includes uptime, SSL and domain checks. You
                can compare them on the{" "}
                <Link href="/pricing" className={TEXT_LINK}>
                  pricing page
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-rule bg-bg" aria-labelledby="who-title">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="label-caps !text-accent">Who it&apos;s for</p>
          <h2 id="who-title" className={"mt-3 max-w-2xl " + H2}>
            For anyone who looks after websites for themselves or for clients
          </h2>
          <ul className="mt-10 grid gap-px border border-rule bg-rule md:grid-cols-3">
            {AUDIENCES.map((a) => (
              <li key={a.who} className="flex min-w-0 flex-col bg-surface p-6">
                <p className="label-caps !text-accent">{a.who}</p>
                <h3 className="mt-3 font-display text-lg font-medium text-ink">{a.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{a.body}</p>
                <Link href={a.href} className={"mt-4 inline-flex min-h-10 items-center self-start text-sm " + TEXT_LINK}>
                  {a.link} →
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            Also see{" "}
            <Link href="/shopify-monitoring" className={TEXT_LINK}>
              Shopify store monitoring
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="border-b border-rule bg-bg" aria-labelledby="how-title">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="label-caps !text-accent">How it works</p>
          <h2 id="how-title" className={"mt-3 " + H2}>
            From adding a site to hearing about a problem
          </h2>
          <ol className="mt-10 grid gap-px border border-rule bg-rule md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="bg-surface p-6">
                <span className="font-display text-sm font-medium tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-display text-lg font-medium text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-muted">
            Want to try a check first? The{" "}
            <Link href="/tools" className={TEXT_LINK}>
              free tools
            </Link>{" "}
            check a site&apos;s status, SSL certificate or domain expiry once, with no account.
          </p>
        </div>
      </section>

      <section className="border-b border-rule bg-bg" aria-labelledby="company-title">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="label-caps !text-accent">The company</p>
            <h2 id="company-title" className={"mt-3 " + H2}>
              A product of Makvion Technologies LLP
            </h2>
            <div className={"mt-4 space-y-5 " + BODY}>
              <p>
                {SITE_NAME} is a product of <strong className="font-medium text-ink">Makvion Technologies LLP</strong>{" "}
                (LLPIN ACX-9309), an India-based company.
              </p>
              <p>
                Questions about monitoring, your plan or a custom site limit? Send a message through the{" "}
                <Link href={contactHref("general")} className={TEXT_LINK}>
                  contact page
                </Link>
                . The team reads every enquiry and aims to reply within 1–2 business days.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <Link href={contactHref("general")} className={"inline-flex min-h-10 items-center " + TEXT_LINK}>
                Contact us →
              </Link>
              <Link href="/privacy" className="inline-flex min-h-10 items-center text-muted underline decoration-rule underline-offset-4 hover:text-ink">
                Privacy Policy
              </Link>
              <Link href="/terms" className="inline-flex min-h-10 items-center text-muted underline decoration-rule underline-offset-4 hover:text-ink">
                Terms of Service
              </Link>
            </div>
          </div>
          <dl className="min-w-0 self-start border border-rule bg-surface p-6 text-sm sm:p-8">
            {COMPANY.map((row, i) => (
              <div key={row.label} className={i > 0 ? "mt-4 border-t border-rule pt-4" : ""}>
                <dt className="label-caps">{row.label}</dt>
                <dd className="mt-1 break-words font-medium text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <SoftCta
          title="Start monitoring with a free trial"
          body={"Starter covers " + PLANS.starter.siteLimit + " sites for $" + PLANS.starter.price + "/month and is free for 30 days. Every plan includes uptime, SSL and domain checks."}
        />
      </div>
    </div>
  );
}
