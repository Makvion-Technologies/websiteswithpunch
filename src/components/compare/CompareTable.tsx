import type { ReactNode } from "react";

export type TableRow = { label: string; cells: ReactNode[]; highlight?: boolean };

/**
 * Comparison table that stays readable at 360px: it scrolls sideways inside its own frame and the
 * first column stays pinned. The last column can be tinted to mark Websites With Punch. Rendered
 * on the server, so there is nothing to hydrate.
 */
export function CompareTable({
  caption,
  head,
  rows,
  highlightLast = false,
  minWidth = "min-w-[40rem]",
}: {
  caption: string;
  head: string[];
  rows: TableRow[];
  highlightLast?: boolean;
  minWidth?: string;
}) {
  const last = head.length - 1;
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto border border-rule focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <table className={`w-full ${minWidth} border-collapse text-left text-sm`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`border-b border-rule bg-surface px-3 py-3 align-bottom font-display text-sm font-medium text-ink sm:px-4 ${
                  i === 0 ? "sticky left-0 z-10 w-28 border-r sm:w-44" : ""
                } ${highlightLast && i === last ? "text-accent" : ""}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th
                scope="row"
                className="sticky left-0 z-10 w-28 border-b border-r border-rule bg-bg px-3 py-3 align-top text-sm font-medium text-ink sm:w-44 sm:px-4"
              >
                {r.label}
              </th>
              {r.cells.map((c, i) => (
                <td
                  key={i}
                  className={`border-b border-rule px-3 py-3 align-top leading-relaxed text-muted sm:px-4 ${
                    (highlightLast && i === r.cells.length - 1) || r.highlight ? "bg-surface text-ink" : ""
                  }`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
