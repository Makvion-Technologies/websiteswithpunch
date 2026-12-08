import type { ReactNode } from "react";
import { asDiagnosis, asVerdict, uptimeSteps, type Diagnosis, type DiagStep, type UptimeNote } from "@/lib/tools/diagnosis";
import { splitPlain } from "@/lib/tools/plain";
import { ExternalLink } from "./ExternalLink";

type Data = Record<string, unknown>;
type Tone = "ok" | "warn" | "bad";

const TONE: Record<Tone, string> = {
  ok: "text-emerald-700 dark:text-emerald-300",
  warn: "text-amber-700 dark:text-amber-300",
  bad: "text-danger",
};

const str = (v: unknown) => (typeof v === "string" && v ? v : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const date = (v: unknown) => {
  const s = str(v);
  return s ? new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
};
const daysTone = (d: number, warn: number): Tone => (d < 0 ? "bad" : d <= 7 ? "bad" : d <= warn ? "warn" : "ok");

function Headline({ tone, big, small }: { tone: Tone; big: string; small: string }) {
  // A plain-language gloss in brackets after a technical headline is shown smaller, same colour.
  const head = splitPlain(big);
  return (
    <div>
      <p className={`break-words font-display text-3xl font-medium tracking-tight sm:text-4xl ${TONE[tone]}`}>
        {head.main}
        {head.gloss && <span className="ml-2 align-middle text-base font-normal tracking-normal sm:text-lg">({head.gloss})</span>}
      </p>
      <p className="mt-1 text-sm text-muted">{small}</p>
    </div>
  );
}

/** Plain key/value list: reads as data (no boxes, no hover), only links inside it are clickable. */
function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="mt-5 cursor-default divide-y divide-rule border-y border-rule">
      {rows.map(([k, v]) => (
        <div key={k} className="grid min-w-0 gap-0.5 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-xs text-muted sm:pt-0.5">{k}</dt>
          <dd className="min-w-0 break-words text-sm font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const STEP_TONE: Record<string, string> = { true: TONE.ok, false: TONE.bad, warn: TONE.warn, null: "text-muted" };

/** The path the checker walked (DNS, connection, SSL, HTTP). */
function Steps({ steps }: { steps: DiagStep[] }) {
  if (!steps.length) return null;
  return (
    <Rows rows={steps.map((s): [string, ReactNode] => [
      s.label,
      <span key={s.label}>
        <span className={`mr-2 text-xs font-semibold uppercase tracking-wide ${STEP_TONE[String(s.ok)] ?? "text-muted"}`}>
          {s.ok === true ? "OK" : s.ok === false ? "Failed" : s.ok === "warn" ? "Warning" : "Skipped"}
        </span>
        {s.text}
      </span>,
    ])} />
  );
}

function Fix({ text }: { text: string }) {
  return (
    <p className="mt-4 text-sm leading-relaxed text-ink">
      <span className="font-semibold">How to fix: </span>
      {text}
    </p>
  );
}

/** A failed check named for what is wrong with the site: headline, the reason, the detail, the steps, the fix. */
function DiagnosisView({ d }: { d: Diagnosis }) {
  return (
    <>
      <Headline tone="bad" big={d.headline} small={d.summary} />
      {d.detail && <p role="alert" className="mt-3 text-sm font-medium text-danger">{d.detail}</p>}
      <Steps steps={d.steps} />
      <Fix text={d.fix} />
    </>
  );
}

function Failed({ text }: { text: string }) {
  return <p role="alert" className="text-sm font-medium text-danger">{text}</p>;
}

const daysText = (d: number) => (d < 0 ? `Expired ${-d} day${d === -1 ? "" : "s"} ago` : `${d} day${d === 1 ? "" : "s"} left`);

export function SslResultView({ d }: { d: Data }) {
  const days = num(d.daysLeft);
  const diag = asDiagnosis(d.diagnosis);
  if (!d.ok || days === null) return diag ? <DiagnosisView d={diag} /> : <Failed text={str(d.error) ?? "We couldn't read a certificate."} />;
  const names = Array.isArray(d.altNames) ? (d.altNames as string[]) : [];
  const covers = names.length > 4 ? `${names.slice(0, 4).join(", ")} and ${names.length - 4} more` : names.join(", ") || "—";
  return (
    <>
      {diag && !d.trusted ? (
        <>
          <Headline tone="bad" big={diag.headline} small={diag.summary} />
          <p role="alert" className="mt-3 text-sm font-medium text-danger">{diag.detail || str(d.trustError) || "Browsers won't trust this certificate."}</p>
        </>
      ) : (
        <>
          <Headline tone={d.trusted ? daysTone(days, 30) : "bad"} big={daysText(days)} small={`SSL certificate for ${String(d.host)}`} />
          {!d.trusted && <p className="mt-3 text-sm font-medium text-danger">{str(d.trustError) ?? "Browsers won't trust this certificate."}</p>}
        </>
      )}
      <Rows rows={[
        ["Expires", date(d.expiresAt)],
        ["Issuer", str(d.issuer) ?? "—"],
        ["Valid from", date(d.validFrom)],
        ["Trusted by browsers", d.trusted ? "Yes" : "No"],
        ["Covers", covers],
        ["Protocol", str(d.protocol) ?? "—"],
      ]} />
      {diag && !d.trusted && <Fix text={diag.fix} />}
    </>
  );
}

export function DomainResultView({ d }: { d: Data }) {
  const days = num(d.daysLeft);
  if (!d.ok || days === null) return <Failed text={str(d.error) ?? "We couldn't find an expiry date."} />;
  return (
    <>
      <Headline tone={daysTone(days, 30)} big={daysText(days)} small={`Registration for ${String(d.domain)}`} />
      <Rows rows={[
        ["Expires", date(d.expiresAt)],
        ["Registrar", str(d.registrar) ?? "Not published"],
        ["Registered", date(d.registeredAt)],
        ["Source", str(d.source) ?? "—"],
      ]} />
    </>
  );
}

/** Smaller amber notes under an "Up" headline: SSL problems or a 4xx answer, each with its fix. */
function Notes({ notes }: { notes: UptimeNote[] }) {
  if (!notes.length) return null;
  return (
    <ul className="mt-4 space-y-2">
      {notes.map((n) => (
        <li key={n.text} className="border-l-[3px] border-amber-500 bg-amber-50 px-3 py-2 text-sm dark:border-amber-400 dark:bg-amber-400/10">
          <p className="font-medium text-amber-700 dark:text-amber-300">{n.text}</p>
          {n.detail && <p className="mt-0.5 text-muted">{n.detail}</p>}
          {n.fix && (
            <p className="mt-1 text-ink">
              <span className="font-semibold">How to fix: </span>
              {n.fix}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function DownResultView({ d }: { d: Data }) {
  const code = num(d.statusCode);
  const ms = num(d.latencyMs);
  const diag = asDiagnosis(d.diagnosis);
  const verdict = asVerdict(d.verdict);
  const checked = date(d.checkedAt) + " " + (str(d.checkedAt) ? new Date(String(d.checkedAt)).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "");
  const answerRows = (): [string, ReactNode][] => [
    ["Status code", code ? String(code) : "—"],
    ["Response time", ms !== null ? `${ms} ms` : "—"],
    ["Final URL", <ExternalLink key="url" url={d.finalUrl} />],
    ["Checked", checked],
  ];

  // Uptime verdict from the API: "Up" whenever the server answers (5xx excepted), with amber notes.
  if (verdict?.state === "up") {
    if (!verdict.notes.length) {
      return (
        <>
          <Headline tone="ok" big="It's up" small={`${String(d.host)} answered our request.`} />
          <Rows rows={answerRows()} />
        </>
      );
    }
    return (
      <>
        <Headline tone="ok" big="Up" small={`${String(d.host)} answered over ${verdict.answeredVia === "https" ? "HTTPS" : "plain HTTP"}.`} />
        <Notes notes={verdict.notes} />
        {diag && <Steps steps={uptimeSteps(diag, "up")} />}
      </>
    );
  }
  if (verdict?.state === "down") {
    const reason = verdict.reason ?? diag;
    return (
      <>
        <Headline tone="bad" big="Down" small={reason?.summary ?? `${String(d.host)} didn't answer.`} />
        {reason && (
          <>
            <p role="alert" className="mt-3 text-sm font-medium text-danger">
              {reason.headline}
              {reason.detail && reason.detail !== reason.headline ? `. ${reason.detail}` : ""}
            </p>
            <Steps steps={reason.steps} />
            <Fix text={reason.fix} />
          </>
        )}
      </>
    );
  }

  if (!d.ok || d.status === "error") {
    if (diag) return <DiagnosisView d={diag} />;
    return (
      <>
        <Headline tone="bad" big="Site didn't load" small={`${String(d.host)} didn't answer the check.`} />
        <p className="mt-3 text-sm font-medium text-danger">{str(d.error) ?? "The request failed."}</p>
      </>
    );
  }
  const up = d.status === "up";
  return (
    <>
      <Headline
        tone={up ? "ok" : "bad"}
        big={up ? "It's up" : "It's down"}
        small={up ? `${String(d.host)} answered our request.` : diag?.summary ?? `${String(d.host)} answered with an error.`}
      />
      <Rows rows={[
        ["Status code", code ? String(code) : "—"],
        ["Response time", ms !== null ? `${ms} ms` : "—"],
        ["Final URL", <ExternalLink key="url" url={d.finalUrl} />],
        ["Checked", date(d.checkedAt) + " " + (str(d.checkedAt) ? new Date(String(d.checkedAt)).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "")],
      ]} />
      {!up && diag && <Fix text={diag.fix} />}
    </>
  );
}
