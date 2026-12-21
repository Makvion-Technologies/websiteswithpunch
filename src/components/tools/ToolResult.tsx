import { DomainResultView, DownResultView, SslResultView } from "./result-views";
import { CheckPulse } from "./CheckPulse";
import { CrossChecks, IsDownNudge, ResultCta, ResultTopCta } from "./ResultActions";

export type ToolKind = "ssl" | "domain" | "down";
type Data = Record<string, unknown>;

/** Result card for the public checkers: the answer, the other two checks, then a result-specific trial offer (a single quiet line on /is-down). */
export function ToolResult({ kind, data, surface = "tool" }: { kind: ToolKind; data: Data; surface?: "tool" | "is-down" }) {
  const host = String(data.host ?? "");
  return (
    <div className="mt-6 border-t border-rule pt-6">
      {host && surface !== "is-down" ? <ResultTopCta kind={kind} host={host} data={data} /> : null}
      {kind === "ssl" && <SslResultView d={data} />}
      {kind === "domain" && <DomainResultView d={data} />}
      {kind === "down" && <DownResultView d={data} />}
      {host ? (
        <>
          <CrossChecks kind={kind} host={host} />
          {surface === "is-down" ? <IsDownNudge /> : <ResultCta kind={kind} host={host} data={data} />}
        </>
      ) : null}
    </div>
  );
}

export function ToolResultSkeleton({ label = "Checking…" }: { label?: string }) {
  return (
    <div
      className="mt-6 flex min-h-[11.5rem] flex-col justify-center border-t border-rule pt-6"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <CheckPulse />
      <p className="ecg-loader-label mt-3 text-center text-sm font-medium text-ink">{label}</p>
    </div>
  );
}
