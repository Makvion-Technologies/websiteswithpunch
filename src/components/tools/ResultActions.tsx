"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { TrackLink } from "@/components/analytics/TrackLink";
import { rememberPendingSite, rememberToolFrom } from "@/lib/pending-site";
import { PLANS } from "@/lib/plans";
import { toolDashboardHref, trialSignupHref } from "@/lib/signup-link";
import { resultCta, topCtaText, type CtaTone } from "@/lib/tools/cta";
import { otherChecks } from "@/lib/tools/cross-links";
import type { ToolKind } from "./ToolResult";

/** One-click links to the other two checks for the same domain, so nobody retypes it or goes Back. */
export function CrossChecks({ kind, host }: { kind: ToolKind; host: string }) {
  return (
    <nav aria-label={`More checks for ${host}`} className="mt-5 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-xs text-muted">Also check {host}:</span>
      {otherChecks(kind, host).map((c) => (
        <Link
          key={c.kind}
          href={c.href}
          className="inline-flex min-h-9 items-center border border-rule px-3 font-medium text-ink hover:border-accent hover:text-accent"
        >
          {c.label}
          <span aria-hidden className="ml-1.5 text-muted">→</span>
        </Link>
      ))}
    </nav>
  );
}

/**
 * Compact strip pinned to the top of a result (Clarity: visitors rarely scroll past the first
 * screen). One line of copy and one button; the fuller offer stays under the result.
 */
export function TopStrip({
  text,
  href,
  signedInHref,
  source,
  onClick,
}: {
  text: string;
  href: string;
  signedInHref: string;
  source: string;
  onClick?: () => void;
}) {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  return (
    <aside
      aria-label="Monitor automatically"
      className="mb-5 flex flex-col gap-3 border border-l-[3px] border-rule border-l-accent bg-accent-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <div className="min-w-0">
        <p className="break-words text-sm font-semibold leading-snug text-ink sm:text-base">{text}</p>
        {!signedIn && <p className="mt-0.5 text-xs text-muted">30-day free trial · card required · cancel anytime</p>}
      </div>
      <TrackLink
        href={signedIn ? signedInHref : href}
        source={source}
        onClick={onClick}
        className="inline-flex min-h-10 w-full shrink-0 items-center justify-center bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
      >
        {signedIn ? "Add to my dashboard" : "Start free trial"}
      </TrackLink>
    </aside>
  );
}

/** Top-of-result strip for the single-domain checkers (SSL, domain, down). */
export function ResultTopCta({ kind, host, data }: { kind: ToolKind; host: string; data: Record<string, unknown> }) {
  const text = topCtaText(kind, data);
  if (!text) return null;
  return (
    <TopStrip
      text={text}
      href={trialSignupHref(host, kind)}
      signedInHref={toolDashboardHref(kind, host)}
      source={`tool-${kind}-top`}
      onClick={() => {
        rememberPendingSite({ name: host, url: `https://${host}` });
        rememberToolFrom(kind);
      }}
    />
  );
}

const TONE: Record<CtaTone, string> = {
  calm: "border-rule border-l-accent bg-accent-soft",
  amber: "border-amber-300 border-l-amber-500 bg-amber-50 dark:border-amber-400/30 dark:border-l-amber-400 dark:bg-amber-400/10",
  red: "border-red-200 border-l-danger bg-red-50 dark:border-red-400/30 dark:border-l-red-400 dark:bg-red-400/10",
};

/**
 * The offer under a result, worded from the result itself (see lib/tools/cta.ts): calm when all is
 * well, amber or red when it expires soon or the site is down. Signs-up carry the checked site;
 * signed-in visitors get "Add to my dashboard" instead of a trial pitch.
 */
export function ResultCta({ kind, host, data }: { kind: ToolKind; host: string; data: Record<string, unknown> }) {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const cta = resultCta(kind, data) ?? {
    tone: "calm" as const,
    title: `Get alerted if ${host} goes down or expires.`,
    body: "We monitor uptime, SSL and domain expiry and email you when something changes.",
  };
  const remember = () => {
    rememberPendingSite({ name: host, url: `https://${host}` });
    rememberToolFrom(kind);
  };
  return (
    <aside
      aria-label="Monitor this site"
      className={`mt-5 border border-l-[3px] px-4 py-3.5 sm:px-5 ${TONE[cta.tone]}`}
    >
      <p className="break-words text-sm font-semibold text-ink sm:text-base">{cta.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{cta.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <TrackLink
          href={signedIn ? toolDashboardHref(kind, host) : trialSignupHref(host, kind)}
          source={`tool-${kind}`}
          onClick={remember}
          className="inline-flex min-h-10 w-full items-center justify-center bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
        >
          {signedIn ? "Add to my dashboard" : "Start 30-day free trial"}
        </TrackLink>
        {!signedIn && (
          <Link href="/pricing" className="inline-flex min-h-9 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            See pricing
          </Link>
        )}
      </div>
      {!signedIn && (
        <p className="mt-2 text-xs text-muted">Card required to start, then ${PLANS.starter.price}/mo. Cancel anytime in the trial and pay nothing.</p>
      )}
    </aside>
  );
}

/** /is-down visitors are mostly checking someone else's site: one quiet line, no pitch. */
export function IsDownNudge() {
  return (
    <p className="mt-5 text-sm text-muted">
      Run a website?{" "}
      <TrackLink href={trialSignupHref(null, "is-down")} source="is-down" className="font-medium text-accent underline underline-offset-4 hover:no-underline">
        Get alerted when yours goes down
      </TrackLink>
      .
    </p>
  );
}
