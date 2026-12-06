import Link from "next/link";
import { TrackLink } from "@/components/analytics/TrackLink";
import { CompareTable } from "@/components/compare/CompareTable";
import { RailLinks } from "@/components/layout/RailLinks";
import { FRAME, SPLIT } from "@/components/layout/frame";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqBlock } from "@/components/seo/FaqBlock";
import { SoftCta } from "@/components/seo/SoftCta";
import { COMPETITORS } from "@/content/compare/competitors";
import { hubFaqs, hubMeta as c } from "@/content/compare/hub";
import { CHECKED, DISCLAIMER, TRIAL_LINE, US_HUB } from "@/content/compare/wwp";
import { FEATURE_LINKS, TOOL_LINKS } from "@/content/links";
import { pageMeta } from "@/lib/seo-meta";

export const metadata = pageMeta({ ...c, og: "compare" });
export const dynamic = "force-static";

const START_HREF = "/signup?plan=starter&from=compare";
const H2 = "font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]";

export default function ComparePage() {
  const rail = (
    <>
      <RailLinks title="Free tools" links={TOOL_LINKS.map(({ href, title }) => ({ href, title }))} more={{ href: "/tools", label: "All free tools" }} />
      <RailLinks title="Monitoring" links={FEATURE_LINKS.slice(0, 5).map(({ href, title }) => ({ href, title }))} />
    </>
  );
  return (
    <div className={`${FRAME} pb-20 pt-8 sm:pt-12`}>
      <Breadcrumbs items={[{ name: "Compare", href: c.path }]} />
      <div className="max-w-[760px]">
        <p className="label-caps mt-8 text-accent">{c.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-[2.4rem] sm:leading-[1.1]">{c.h1}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{c.intro}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <TrackLink
            href={START_HREF}
            source="compare_hub"
            className="inline-flex items-center bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Start 30-day free trial
          </TrackLink>
          <Link href="/pricing" className="inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            See pricing
          </Link>
        </div>
        <p className="mt-3 text-xs text-muted">{TRIAL_LINE}</p>
        <p className="mt-6 border-t border-rule pt-4 text-xs leading-relaxed text-muted">
          <span className="font-medium text-ink">Last checked: {CHECKED}.</span> {DISCLAIMER}
        </p>
      </div>

      <section aria-labelledby="matrix" className="mt-12">
        <h2 id="matrix" className={H2}>The short version</h2>
        <div className="mt-6">
          <CompareTable
            caption="Uptime monitoring tools compared with Websites With Punch"
            head={["Tool", "Free plan", "Paid plans", "Check interval", "SSL and domain expiry"]}
            minWidth="min-w-[52rem]"
            rows={[
              { label: "Websites With Punch", highlight: true, cells: [US_HUB.free, US_HUB.paid, US_HUB.interval, US_HUB.expiry] },
              ...COMPETITORS.filter((x) => !x.checklist).map((x) => ({
                label: x.name,
                cells: [x.hub.free, x.hub.paid, x.hub.interval, x.hub.expiry],
              })),
            ]}
          />
        </div>
        <p className="mt-3 text-xs text-muted">Prices in US dollars, before tax. Scroll sideways on a small screen.</p>
      </section>

      <div className={`mt-16 ${SPLIT}`}>
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="pages">
            <h2 id="pages" className={H2}>Read a full comparison</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {COMPETITORS.map((x) => (
                <li key={x.slug} className="border border-rule p-5">
                  <Link href={`/compare/${x.slug}`} className="font-display text-lg font-medium text-ink hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    {x.eyebrow}
                  </Link>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{x.summary}</p>
                </li>
              ))}
            </ul>
          </section>

          <FaqBlock faqs={hubFaqs} />

          <SoftCta
            title="Try it free for 30 days"
            body={`Add your sites and see uptime, SSL days left and domain days left on one dashboard. ${TRIAL_LINE}`}
            href={START_HREF}
            source="compare_hub"
          />
        </div>
        <aside aria-label="Related" className="min-w-0">
          <div className="space-y-10 lg:sticky lg:top-24">{rail}</div>
        </aside>
      </div>
    </div>
  );
}
