"use client";

import Link from "next/link";
import { rememberPendingSite } from "@/lib/pending-site";
import { PLANS } from "@/lib/plans";
import { trialSignupHref } from "@/lib/signup-link";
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

/** One quiet row under a result: monitoring for this domain, with the Starter trial. */
export function TrialBar({ host }: { host: string }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-rule bg-accent-soft px-3 py-2.5 sm:px-4">
      <p className="min-w-0 flex-1 text-sm text-ink">
        <span className="break-words">Get alerted if <strong className="font-semibold">{host}</strong> goes down or expires.</span>{" "}
        <span className="whitespace-nowrap text-xs text-muted">30-day free trial, then ${PLANS.starter.price}/mo</span>
      </p>
      <Link
        href={trialSignupHref(host)}
        onClick={() => rememberPendingSite({ name: host, url: `https://${host}` })}
        className="inline-flex min-h-9 shrink-0 items-center justify-center bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
      >
        Start free trial
      </Link>
    </div>
  );
}
