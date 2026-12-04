"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { track } from "@/lib/analytics/track";
import { autoAddOutcome } from "@/lib/pending-site-add";
import { AddSiteModal } from "@/components/AddSiteModal";
import { takePendingSite, type PendingSite } from "@/lib/pending-site";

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
    const site = takePendingSite();
    if (!site) return;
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
