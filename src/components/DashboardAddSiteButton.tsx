"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { track } from "@/lib/analytics/track";
import { autoAddOutcome } from "@/lib/pending-site-add";
import { AddSiteModal } from "@/components/AddSiteModal";
import { takePendingSite, takePendingSites, type PendingSite } from "@/lib/pending-site";

export function DashboardAddSiteButton({
  atLimit,
  label = "Add site",
  variant = "ink",
  pickUpPending = false,
}: {
  atLimit: boolean;
  label?: string;
  variant?: "ink" | "accent";
  /** Add the site checked before signup, once there is room for it (one button per page). If it can't be added
   *  automatically, the Add site form opens prefilled. */
  pickUpPending?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState<PendingSite | null>(null);

  useEffect(() => {
    // At the limit (or no plan yet) the remembered site stays put until there's room for it.
    if (!pickUpPending || atLimit) return;
    // takePendingSite() clears the stored site as it reads it, so a second effect run (Strict Mode,
    // a refresh while the request is in flight) finds nothing and can't add it twice.
    const first = takePendingSite();
    const queue = [...(first ? [first] : []), ...takePendingSites().filter((s) => s.url !== first?.url)];
    if (!queue.length) return;
    if (queue.length > 1) {
      void addMany(queue);
      return;
    }
    const site = queue[0];
    void (async () => {
      try {
        const res = await fetch("/api/sites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: site.name, url: site.url }),
        });
        const data = await res.json().catch(() => ({}));
        const outcome = autoAddOutcome(res.status, data?.code);
        if (outcome === "added") {
          track("site_autoadd");
          toast(`${site.name} is added and being monitored.`, "success");
          router.refresh();
          return;
        }
        if (outcome === "exists") {
          toast(`You're already monitoring ${site.name}.`, "info");
          return;
        }
      } catch {
        // network error: fall through to the manual form
      }
      setPrefill(site);
      setOpen(true);
    })();

    /** A list from the bulk checker: add one at a time until the plan is full. */
    async function addMany(list: PendingSite[]) {
      let added = 0;
      let already = 0;
      let firstFailed: PendingSite | null = null;
      let left = 0;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        try {
          const res = await fetch("/api/sites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: s.name, url: s.url }),
          });
          const data = await res.json().catch(() => ({}));
          const outcome = autoAddOutcome(res.status, data?.code);
          if (outcome === "added") {
            added++;
            track("site_autoadd", { from: "bulk" });
            continue;
          }
          if (outcome === "exists") {
            already++;
            continue;
          }
          firstFailed ??= s;
          // Plan full or rate limited: stop here, the rest can't be added either.
          if (data?.code === "SITE_LIMIT" || res.status === 429) {
            left = list.length - i;
            break;
          }
          left++;
        } catch {
          firstFailed ??= s;
          left++;
        }
      }
      if (added) router.refresh();
      const parts: string[] = [];
      if (added) parts.push(`${added} site${added === 1 ? " is" : "s are"} added and being monitored.`);
      if (already) parts.push(`${already} ${already === 1 ? "was" : "were"} already on your dashboard.`);
      if (left) parts.push(`${left} couldn't be added${added ? " (your plan may be full)" : ""}.`);
      if (parts.length) toast(parts.join(" "), left ? "info" : "success");
      if (!added && !already && firstFailed) {
        setPrefill(firstFailed);
        setOpen(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickUpPending, atLimit]);

  if (atLimit) {
    return (
      <Link
        href="/plan"
        title="Site limit reached"
        className="inline-flex rounded-none border border-rule bg-accent-soft px-4 py-2 text-sm font-medium text-ink hover:border-accent"
      >
        Get more sites
      </Link>
    );
  }

  const btnClass =
    variant === "accent"
      ? "inline-flex rounded-none bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
      : "rounded-none bg-solid px-4 py-2 text-sm font-medium text-solid-fg hover:opacity-90";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnClass}>
        {label}
      </button>
      <AddSiteModal
        key={prefill?.url ?? "add"}
        open={open}
        onClose={() => {
          setOpen(false);
          setPrefill(null);
        }}
        initialName={prefill?.name}
        initialUrl={prefill?.url}
      />
    </>
  );
}
