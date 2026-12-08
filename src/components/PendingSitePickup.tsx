"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/Toast";
import { DashboardSkeleton, SiteSkeleton } from "@/components/PageSkeletons";
import { Sk, SkCard, SkStatus } from "@/components/skeleton/Sk";
import { awaitBilling } from "@/components/billing/awaitBilling";
import { track, trackOnce } from "@/lib/analytics/track";
import { FAST_CHECKS } from "@/lib/monitor/config";
import {
  gatherPending,
  peekToolFrom,
  takeToolFrom,
  type PendingSite,
} from "@/lib/pending-site";
import { autoAddOutcome } from "@/lib/pending-site-add";
import { cleanSiteParam } from "@/lib/signup-link";
import {
  parseToolFrom,
  toolLandingPath,
  toolLandingToast,
  type LandingSite,
  type ToolFrom,
} from "@/lib/tool-from";

const QUEUE_KEY = "wwp:pickup-queue";

type Phase = "off" | "confirming" | "adding";
type Queue = { sites: PendingSite[]; from: ToolFrom | null; checkout: boolean };

function hostOf(s: PendingSite): string {
  return s.name.replace(/^https?:\/\//, "").split(/[/?#:]/)[0] || s.name;
}

function siteIdOf(data: { site?: { id?: unknown }; siteId?: unknown }): string {
  if (typeof data.site?.id === "string") return data.site.id;
  if (typeof data.siteId === "string") return data.siteId;
  return "";
}

function readSessionQueue(): Queue | null {
  try {
    const raw = sessionStorage.getItem(QUEUE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { sites?: unknown; from?: unknown; checkout?: unknown };
    if (!Array.isArray(v.sites)) return null;
    const sites = v.sites.filter((s): s is PendingSite => !!s && typeof (s as PendingSite).name === "string" && typeof (s as PendingSite).url === "string");
    return { sites, from: parseToolFrom(v.from), checkout: v.checkout === true };
  } catch {
    return null;
  }
}

/** One in-flight pickup per tab (survives React Strict Mode remounts). */
let flight: Promise<void> | null = null;

async function runPickup(opts: {
  fromParam: ToolFrom | null;
  siteParam: string | null;
  checkout: string | null;
  subscriptionId: string | null;
  toast: (message: string, kind?: "success" | "info" | "error") => void;
  replace: (href: string) => void;
  refresh: () => void;
  setPhase: (p: Phase) => void;
}): Promise<void> {
  const waitingCheckout = opts.checkout === "done";
  const stored = readSessionQueue();
  const from = opts.fromParam ?? stored?.from ?? peekToolFrom();
  let sites = stored?.sites ?? [];
  if (!sites.length) sites = gatherPending(opts.siteParam);

  if (!sites.length && !waitingCheckout) {
    takeToolFrom();
    sessionStorage.removeItem(QUEUE_KEY);
    opts.setPhase("off");
    return;
  }

  if (sites.length) {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify({ sites, from, checkout: waitingCheckout }));
  }

  if (waitingCheckout && (from || sites.length)) {
    opts.setPhase("confirming");
    let plan: string | undefined;
    const done = await awaitBilling(
      (st) => {
        if (st.plan === "free") return false;
        plan = st.plan;
        return true;
      },
      { subscriptionId: opts.subscriptionId ?? undefined, tries: 30, everyMs: 3000 },
    );
    if (done && plan && plan !== "free") {
      trackOnce(`return-${opts.subscriptionId ?? "x"}`, plan === "starter" ? "trial_start" : "paid_start", { plan });
    }
  }

  if (!sites.length) {
    takeToolFrom();
    sessionStorage.removeItem(QUEUE_KEY);
    opts.setPhase("off");
    return;
  }

  opts.setPhase("adding");
  const added: LandingSite[] = [];
  const existing: LandingSite[] = [];
  const failedHosts: string[] = [];
  let reason: "limit" | "error" | null = null;

  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    const host = hostOf(s);
    try {
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: s.name, url: s.url }),
      });
      const data = (await res.json().catch(() => ({}))) as { site?: { id?: unknown }; siteId?: unknown; code?: unknown };
      const outcome = autoAddOutcome(res.status, data?.code);
      const id = siteIdOf(data);
      if (outcome === "added") {
        added.push({ id, host });
        track("site_autoadd", from ? { from } : undefined);
        continue;
      }
      if (outcome === "exists") {
        existing.push({ id, host });
        continue;
      }
      failedHosts.push(host);
      if (data?.code === "SITE_LIMIT" || res.status === 429) {
        reason = "limit";
        for (let j = i + 1; j < sites.length; j++) failedHosts.push(hostOf(sites[j]));
        break;
      }
      reason ??= "error";
    } catch {
      failedHosts.push(host);
      reason ??= "error";
    }
  }

  takeToolFrom();
  sessionStorage.removeItem(QUEUE_KEY);
  const kept = [...added, ...existing].filter((s) => s.id);
  const note = toolLandingToast({ from, added, existing, failedHosts, reason, fast: FAST_CHECKS });
  opts.toast(note.message, note.kind);
  const dest = toolLandingPath(from, kept);
  const here = `${window.location.pathname}${window.location.search}`;
  if (here !== dest) opts.replace(dest);
  else if (waitingCheckout || opts.fromParam) opts.replace(dest);
  else opts.refresh();
  opts.setPhase("off");
}

function ExpirySkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true">
      <div>
        <h1 className="font-display text-2xl font-medium">
          <span className="invisible">Expiry calendar</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Adding your sites…</p>
      </div>
      <SkCard>
        <div className="border-b border-rule px-4 py-3 text-sm">
          <Sk>Upcoming expiries</Sk>
        </div>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="border-b border-rule px-4 py-3 last:border-b-0">
            <p className="text-sm">
              <Sk>example.com</Sk>
            </p>
            <p className="text-xs">
              <Sk>SSL and domain dates</Sk>
            </p>
          </div>
        ))}
      </SkCard>
    </div>
  );
}

function PickupSkeleton({ from, phase }: { from: ToolFrom | null; phase: "confirming" | "adding" }) {
  const label = phase === "confirming" ? "Confirming your plan…" : from === "bulk" ? "Adding your sites…" : "Adding your site…";
  const body =
    from === "ssl" || from === "domain" || from === "down" ? (
      <SiteSkeleton />
    ) : from === "bulk" ? (
      <ExpirySkeleton />
    ) : (
      <DashboardSkeleton />
    );
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <SkStatus label={label} />
      <p className="sr-only">{label}</p>
      {body}
    </div>
  );
}

function PickupGate({ children }: { children: ReactNode }) {
  const search = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const fromParam = parseToolFrom(search.get("from"));
  const checkout = search.get("checkout");
  const urlGate = Boolean(fromParam);
  const [phase, setPhase] = useState<Phase>(urlGate ? (checkout === "done" ? "confirming" : "adding") : "off");

  useEffect(() => {
    let live = true;
    const set: typeof setPhase = (p) => {
      if (live) setPhase(p);
    };
    if (!flight) {
      flight = runPickup({
        fromParam,
        siteParam: cleanSiteParam(search.get("site")),
        checkout,
        subscriptionId: search.get("subscription_id"),
        toast,
        replace: (href) => router.replace(href),
        refresh: () => router.refresh(),
        setPhase: set,
      }).finally(() => {
        flight = null;
      });
    }
    void flight.finally(() => {
      if (live) setPhase("off");
    });
    return () => {
      live = false;
    };
    // Pickup starts once per visit; query changes after our own replace shouldn't re-run it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase !== "off") return <PickupSkeleton from={fromParam} phase={phase} />;
  return children;
}

/**
 * After a tool CTA or checkout, add any carried site(s) behind a skeleton, then open the
 * matching dashboard view with one short toast. Lives in the dashboard layout so every
 * landing path shares the same behaviour.
 */
export function PendingSitePickup({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <PickupGate>{children}</PickupGate>
    </Suspense>
  );
}
