import Link from "next/link";
import { Article } from "./Article";
import { Breadcrumbs } from "./Breadcrumbs";
import { FaqBlock } from "./FaqBlock";
import { JsonLd } from "./JsonLd";
import { SoftCta } from "./SoftCta";
import { RailLinks } from "@/components/layout/RailLinks";
import { SPLIT } from "@/components/layout/frame";
import { BuyerDepth, Panel } from "@/components/buyer/BuyerDepth";
import type { Depth, PanelSpec } from "@/components/buyer/types";
import { FEATURE_LINKS, SOLUTION_LINKS } from "@/content/links";
import { CUSTOM, CUSTOM_MAX_SITES, PLANS, type PaidPlan } from "@/lib/plans";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import type { ArticleSection, Faq, RelatedLink } from "./types";

export type SolutionContent = {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  facts: string[];
  hero: PanelSpec;
  without: string;
  withPunch: string;
  includesTitle: string;
  includes: RelatedLink[];
  depth: Depth;
  fit: PaidPlan;
  fitNote: string;
  sections: ArticleSection[];
  faqs: Faq[];
};

const H2 = "font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]";

function Plans({ fit, note }: { fit: PaidPlan; note: string }) {
  const rows = [
    { id: "starter", name: PLANS.starter.name, sites: PLANS.starter.siteLimit + " sites", price: "$" + PLANS.starter.price + "/mo", extra: "30-day free trial" },
    { id: "pro", name: PLANS.pro.name, sites: PLANS.pro.siteLimit + " sites", price: "$" + PLANS.pro.price + "/mo", extra: "5 status pages" },
    { id: "business", name: PLANS.business.name, sites: PLANS.business.siteLimit + " sites", price: "$" + PLANS.business.price + "/mo", extra: "20 status pages" },
    { id: "custom", name: "Custom", sites: "Up to " + CUSTOM_MAX_SITES, price: "from $" + (PLANS.business.price + CUSTOM.blockPrice) + "/mo", extra: "+25 sites per $" + CUSTOM.blockPrice },
  ];
  return (
    <section aria-labelledby="plans-title">
      <p className="label-caps !text-accent">Pricing</p>
      <h2 id="plans-title" className={"mt-3 " + H2}>Priced by sites, not seats</h2>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{note}</p>
      <ul className="mt-8 grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => {
          const on = r.id === fit;
          return (
            <li key={r.id} className={"relative bg-surface p-5 " + (on ? "shadow-[inset_0_3px_0_0_hsl(var(--accent))]" : "")}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-lg font-medium text-ink">{r.name}</p>
                {on && <span className="label-caps !text-accent">Best fit</span>}
              </div>
              <p className="mt-4 font-display text-3xl font-medium tracking-tight text-ink">{r.sites}</p>
              <p className="mt-1 text-sm text-ink">{r.price}</p>
              <p className="mt-1 text-xs text-muted">{r.extra}</p>
            </li>
          );
        })}
      </ul>
      <Link href="/pricing" className="mt-4 inline-flex min-h-10 items-center text-sm font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
        Compare plans in detail →
      </Link>
    </section>
  );
}

/** Buyer-intent landing page (audience or platform): hero with a product panel, then depth, plans, explainer and FAQ. */
export function SolutionPage({ c }: { c: SolutionContent }) {
  const url = SITE_URL + c.path;
  const data = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": url + "#webpage",
    url,
    name: c.title,
    description: c.description,
    isPartOf: { "@id": SITE_URL + "/#website" },
    publisher: { "@id": SITE_URL + "/#organization" },
    about: {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: String(PLANS.starter.price), offerCount: 4 },
    },
  };
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <JsonLd data={data} />
      <Breadcrumbs items={[{ name: c.eyebrow, href: c.path }]} />
      <div className="mt-8 grid min-w-0 items-center gap-10 md:grid-cols-2 md:gap-14">
        <div className="min-w-0">
          <p className="label-caps text-accent">{c.eyebrow}</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-[2.6rem] sm:leading-[1.1]">{c.h1}</h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{c.intro}</p>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {c.facts.map((f) => (
              <li key={f} className="flex gap-2.5 text-sm text-ink">
                <span aria-hidden className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 bg-accent" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={"/signup?plan=" + c.fit} className="inline-flex items-center bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover">
              Start free trial
            </Link>
            <Link href="/tools/bulk-ssl-domain-checker" className="inline-flex items-center border border-rule px-5 py-3 text-sm font-medium text-ink hover:bg-surface">
              Check 20 sites free
            </Link>
          </div>
        </div>
        <div className="min-w-0">
          <Panel spec={c.hero} />
        </div>
      </div>

      <dl className="mt-20 grid border border-rule bg-surface sm:grid-cols-2">
        <div className="p-6 sm:p-8">
          <dt className="label-caps">Without</dt>
          <dd className="mt-3 font-display text-lg leading-snug text-muted sm:text-xl">{c.without}</dd>
        </div>
        <div className="border-t border-rule p-6 sm:border-l sm:border-t-0 sm:p-8">
          <dt className="label-caps !text-accent">With Websites With Punch</dt>
          <dd className="mt-3 font-display text-lg leading-snug text-ink sm:text-xl">{c.withPunch}</dd>
        </div>
      </dl>

      <section aria-labelledby="includes-title" className="mt-20">
        <p className="label-caps !text-accent">What&apos;s included</p>
        <h2 id="includes-title" className={"mt-3 " + H2}>{c.includesTitle}</h2>
        <ul className="mt-8 grid gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {c.includes.map((l) => (
            <li key={l.href} className="bg-bg">
              <Link href={l.href} className="group block h-full px-5 py-5 hover:bg-surface">
                <span className="font-display text-base font-medium text-ink group-hover:text-accent">{l.title} →</span>
                <span className="mt-1.5 block text-sm leading-relaxed text-muted">{l.body}</span>
              </Link>
            </li>
          ))}
          {Array.from({ length: (6 - (c.includes.length % 6)) % 6 }, (_, i) => (
            <li key={"fill-" + i} aria-hidden className="hidden bg-bg sm:block" />
          ))}
        </ul>
      </section>

      <BuyerDepth d={c.depth} current={c.path} />

      <div className="mt-20">
        <Plans fit={c.fit} note={c.fitNote} />
      </div>

      <div className={"mt-20 " + SPLIT}>
        <div className="min-w-0 space-y-16">
          <Article sections={c.sections} />
          <FaqBlock faqs={[...c.faqs, ...c.depth.faqs]} />
          <SoftCta
            title="Start with a 30-day free trial"
            body={"Starter covers 10 sites for $5/month and is free for 30 days. Pro covers 30 sites, Business 100 and Custom up to " + CUSTOM_MAX_SITES + ". Every plan includes uptime, SSL and domain checks."}
            href={"/signup?plan=" + c.fit}
          />
        </div>
        <aside aria-label="Related" className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <div className="space-y-10">
              <RailLinks title="Also built for" links={SOLUTION_LINKS.filter((l) => l.href !== c.path)} />
              <RailLinks title="Features" links={FEATURE_LINKS.slice(0, 4)} more={{ href: "/features", label: "All features" }} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
