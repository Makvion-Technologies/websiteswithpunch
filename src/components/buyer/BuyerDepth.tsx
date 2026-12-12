import Link from "next/link";
import { SOLUTION_LINKS } from "@/content/links";
import { MonitorsPanel, RenewalsPanel } from "./panels";
import type { Depth, PanelSpec, Step } from "./types";

export function Panel({ spec }: { spec: PanelSpec }) {
  return spec.kind === "monitors" ? (
    <MonitorsPanel sites={spec.sites} plan={spec.plan} active={spec.active} limit={spec.limit} label={spec.label} />
  ) : (
    <RenewalsPanel rows={spec.rows} label={spec.label} />
  );
}

const H2 = "font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]";

function UseCases({ d }: { d: Depth }) {
  return (
    <section aria-labelledby="use-cases-title" className="grid min-w-0 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
      <div className="min-w-0">
        <p className="label-caps !text-accent">Use cases</p>
        <h2 id="use-cases-title" className={"mt-3 " + H2}>{d.title}</h2>
        <p className="mt-3 text-base leading-relaxed text-muted">{d.intro}</p>
        <ul className="mt-8 border-t border-rule">
          {d.useCases.map((u) => (
            <li key={u.who} className="grid gap-1.5 border-b border-rule py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-6">
              <p className="label-caps !text-accent sm:pt-1.5">{u.who}</p>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-medium text-ink">{u.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{u.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 lg:pt-12">
        <Panel spec={d.panel} />
      </div>
    </section>
  );
}

export function Steps({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <section aria-labelledby="how-title">
      <p className="label-caps !text-accent">How it works</p>
      <h2 id="how-title" className={"mt-3 " + H2}>{title}</h2>
      <ol className="mt-8 grid gap-px border border-rule bg-rule md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-surface p-6">
            <span className="font-display text-sm font-medium tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-3 font-display text-lg font-medium text-ink">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const bandLink = "inline-flex min-h-10 items-center text-sm text-solid-fg/80 underline decoration-solid-fg/25 underline-offset-4 hover:text-solid-fg hover:decoration-solid-fg";

/** Ink band: the free bulk checker as the hand-off, plus solution and comparison links. */
export function LinkBand({ current, compare }: { current?: string; compare: Depth["compare"] }) {
  const solutions = SOLUTION_LINKS.filter((l) => l.href !== current);
  return (
    <section aria-labelledby="band-title" className="bg-solid p-6 text-solid-fg sm:p-10">
      <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-14">
        <div className="min-w-0">
          <p className="label-caps !text-solid-fg/55">Free · no account</p>
          <h2 id="band-title" className="mt-3 font-display text-2xl font-medium tracking-tight sm:text-3xl">Check every client site in one go</h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-solid-fg/70 sm:text-base">
            Paste up to 20 domains into the bulk checker. You get SSL and domain expiry for each, sorted by the soonest renewal, with a CSV to share.
          </p>
          <Link href="/tools/bulk-ssl-domain-checker" className="mt-6 inline-flex items-center gap-2 bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover">
            Open the bulk checker <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="grid min-w-0 gap-8 sm:grid-cols-2">
          <nav aria-label="Built for">
            <p className="label-caps !text-solid-fg/55">Built for</p>
            <ul className="mt-2">
              {solutions.map((l) => (
                <li key={l.href}><Link href={l.href} className={bandLink}>{l.title}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Comparing tools">
            <p className="label-caps !text-solid-fg/55">Comparing tools?</p>
            <ul className="mt-2">
              {compare.map((l) => (
                <li key={l.href}><Link href={l.href} className={bandLink}>{l.title}</Link></li>
              ))}
              <li><Link href="/compare" className={bandLink}>All comparisons</Link></li>
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}

/** Use cases + panel, steps and the link band, stacked below a page hero. */
export function BuyerDepth({ d, current }: { d: Depth; current?: string }) {
  return (
    <div className="mt-20 space-y-20 sm:mt-24">
      <UseCases d={d} />
      <Steps title={d.stepsTitle} steps={d.steps} />
      <LinkBand current={current} compare={d.compare} />
    </div>
  );
}
