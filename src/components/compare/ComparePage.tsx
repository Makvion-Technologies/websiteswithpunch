import Link from "next/link";
import { TrackLink } from "@/components/analytics/TrackLink";
import { RailLinks } from "@/components/layout/RailLinks";
import { FRAME, SPLIT } from "@/components/layout/frame";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqBlock } from "@/components/seo/FaqBlock";
import { SoftCta } from "@/components/seo/SoftCta";
import { COMPETITORS } from "@/content/compare/competitors";
import { ROW_LABELS, type Competitor } from "@/content/compare/types";
import { CHECKED, DISCLAIMER, TRIAL_LINE, US } from "@/content/compare/wwp";
import { TOOL_LINKS } from "@/content/links";
import { CompareTable } from "./CompareTable";

const START_HREF = "/signup?plan=starter&from=compare";
const H2 = "font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]";
const P = "mt-4 text-base leading-relaxed text-muted";

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-base leading-relaxed text-muted">
          <span aria-hidden className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 bg-accent" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** Where you'd pick each tool: two plain boxes, no decoration. */
function Verdict({ c }: { c: Competitor }) {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2">
      <div className="border border-rule p-5">
        <p className="label-caps text-muted">Pick {c.name} if</p>
        <p className="mt-2 text-sm leading-relaxed text-ink">{c.pickThem}</p>
      </div>
      <div className="border border-rule bg-surface p-5">
        <p className="label-caps text-accent">Pick Websites With Punch if</p>
        <p className="mt-2 text-sm leading-relaxed text-ink">{c.pickUs}</p>
      </div>
    </div>
  );
}

/** One "X alternative" page: honest summary, table, strengths on both sides, FAQ and sources. */
export function ComparePage({ c }: { c: Competitor }) {
  const source = `compare_${c.slug}`;
  const others = COMPETITORS.filter((o) => o.slug !== c.slug);
  const rail = (
    <>
      <RailLinks
        title="Other comparisons"
        links={others.map((o) => ({ href: `/compare/${o.slug}`, title: o.eyebrow }))}
        more={{ href: "/compare", label: "All comparisons" }}
      />
      <RailLinks title="Free tools" links={TOOL_LINKS.map(({ href, title }) => ({ href, title }))} />
    </>
  );
  return (
    <div className={`${FRAME} pb-20 pt-8 sm:pt-12`}>
      <Breadcrumbs items={[{ name: "Compare", href: "/compare" }, { name: c.eyebrow, href: `/compare/${c.slug}` }]} />
      <div className="max-w-[760px]">
        <p className="label-caps mt-8 text-accent">{c.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-[2.4rem] sm:leading-[1.1]">{c.h1}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{c.intro}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <TrackLink
            href={START_HREF}
            source={source}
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

      <section aria-labelledby="table-title" className="mt-12">
        <h2 id="table-title" className={H2}>
          {c.checklist ? "What to check in a replacement" : `${c.name} vs Websites With Punch at a glance`}
        </h2>
        <div className="mt-6">
          {c.checklist ? (
            <CompareTable
              caption={`What to check when replacing ${c.name}, and how Websites With Punch answers`}
              head={["Question", "Websites With Punch"]}
              rows={c.checklist.map((r) => ({ label: r.label, cells: [r.us] }))}
              highlightLast
              minWidth="min-w-[28rem]"
            />
          ) : (
            <CompareTable
              caption={`${c.name} compared with Websites With Punch`}
              head={["", c.name, "Websites With Punch"]}
              rows={c.rows.map((r) => ({ label: ROW_LABELS[r.key], cells: [r.them, US[r.key]] }))}
              highlightLast
              minWidth="min-w-[44rem]"
            />
          )}
        </div>
        <p className="mt-3 text-xs text-muted">Prices in US dollars, before tax. Scroll sideways on a small screen.</p>
      </section>

      <Verdict c={c} />

      <div className={`mt-16 ${SPLIT}`}>
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="they-win">
            <h2 id="they-win" className={H2}>
              {c.checklist ? "Before you pick us" : `Where ${c.name} is stronger`}
            </h2>
            <Bullets items={c.theyWin} />
          </section>

          <section aria-labelledby="we-win">
            <h2 id="we-win" className={H2}>Where Websites With Punch fits better</h2>
            <Bullets items={c.weWin} />
          </section>

          {c.extra?.map((s) => (
            <section key={s.h}>
              <h2 className={H2}>{s.h}</h2>
              {s.p.map((t) => (
                <p key={t.slice(0, 40)} className={P}>{t}</p>
              ))}
            </section>
          ))}

          <FaqBlock faqs={c.faqs} />

          <section aria-labelledby="sources">
            <h2 id="sources" className={H2}>Sources</h2>
            <p className={P}>Last checked {CHECKED}. These are the pages we used for {c.name}&apos;s details.</p>
            <ul className="mt-4 space-y-2 text-sm">
              {c.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} rel="noopener noreferrer" target="_blank" className="break-words text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <SoftCta
            title="Try it free for 30 days"
            body={`Add your sites and see uptime, SSL days left and domain days left on one dashboard. ${TRIAL_LINE}`}
            href={START_HREF}
            source={source}
          />
        </div>
        <aside aria-label="Related" className="min-w-0">
          <div className="space-y-10 lg:sticky lg:top-24">{rail}</div>
        </aside>
      </div>
    </div>
  );
}
