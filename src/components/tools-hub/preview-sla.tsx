import { MiniPanel, MiniStage, okTag } from "./Stage";

const ROWS = [
  ["Per day", "1m 26s"],
  ["Per week", "10m 5s"],
  ["Per month", "43m 50s"],
  ["Per year", "8h 45m 58s"],
] as const;

/** Uptime calculator preview: allowed downtime at 99.9%. */
export function SlaPreview() {
  return (
    <MiniStage>
      <MiniPanel title="uptime · 99.9%" tag={okTag}>
        <p className="font-display text-2xl font-medium tracking-tight text-ink">99.9% uptime</p>
        <p className="mt-1 text-[11px] text-muted">Allowed downtime, average month 30.44 days</p>
        <dl className="mt-3 border border-dashed border-rule">
          {ROWS.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-dashed border-rule px-2.5 py-1.5 last:border-b-0">
              <dt className="text-[11px] text-muted">{k}</dt>
              <dd className="text-[11px] font-medium tabular-nums text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </MiniPanel>
    </MiniStage>
  );
}
