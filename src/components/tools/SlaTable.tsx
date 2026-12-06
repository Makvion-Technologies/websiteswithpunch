import { PERIOD_NOTE, referenceRows } from "@/lib/tools/sla";

const COLS = ["Uptime", "Per day", "Per week", "Per month", "Per quarter", "Per year"] as const;

/** Static reference table of common SLA levels, server-rendered for crawlers and readers. */
export function SlaTable() {
  const rows = referenceRows();
  return (
    <section aria-labelledby="sla-table-title" className="mt-12">
      <h2 id="sla-table-title" className="font-display text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
        Common SLA levels at a glance
      </h2>
      <p className="mt-4 text-base leading-relaxed text-muted">
        The same figures the calculator uses, for the percentages people look up most often. {PERIOD_NOTE}
      </p>
      <div className="mt-5 overflow-x-auto border border-rule">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="sr-only">Allowed downtime for common uptime percentages, using calendar-average periods</caption>
          <thead className="border-b border-rule bg-surface">
            <tr>
              {COLS.map((c) => (
                <th key={c} scope="col" className="px-3 py-2.5 font-medium text-ink sm:px-4">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.percent} className="border-b border-rule last:border-b-0">
                <th scope="row" className="px-3 py-2.5 font-medium tabular-nums text-ink sm:px-4">
                  {r.label}
                </th>
                <td className="px-3 py-2.5 tabular-nums text-muted sm:px-4">{r.day}</td>
                <td className="px-3 py-2.5 tabular-nums text-muted sm:px-4">{r.week}</td>
                <td className="px-3 py-2.5 tabular-nums text-muted sm:px-4">{r.month}</td>
                <td className="px-3 py-2.5 tabular-nums text-muted sm:px-4">{r.quarter}</td>
                <td className="px-3 py-2.5 tabular-nums text-muted sm:px-4">{r.year}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
