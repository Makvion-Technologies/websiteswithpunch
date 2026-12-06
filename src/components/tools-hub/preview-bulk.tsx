import { MiniPanel, MiniStage, okTag } from "./Stage";

/** Hue on the expiry scale (green → red) for the sample rows. */
const ROWS = [
  ["client-shop.com", "12d", 0],
  ["agency-site.co.uk", "27d", 28],
  ["example.org", "84d", 120],
  ["blog.example.com", "212d", 142],
] as const;

/** Bulk checker preview: a few domains sorted by the soonest renewal. */
export function BulkPreview() {
  return (
    <MiniStage>
      <MiniPanel title="bulk · soonest first" tag={okTag}>
        <p className="font-display text-2xl font-medium tracking-tight text-ink">4 domains</p>
        <p className="mt-1 text-[11px] text-muted">SSL and domain expiry, sorted by days left</p>
        <dl className="mt-3 border border-dashed border-rule">
          {ROWS.map(([k, v, h]) => (
            <div key={k} className="flex items-center justify-between gap-3 border-b border-dashed border-rule px-2.5 py-1.5 last:border-b-0">
              <dt className="truncate text-[11px] text-muted">{k}</dt>
              <dd className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums text-ink">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: `hsl(${h} 72% 46%)` }} />
                {v}
              </dd>
            </div>
          ))}
        </dl>
      </MiniPanel>
    </MiniStage>
  );
}
