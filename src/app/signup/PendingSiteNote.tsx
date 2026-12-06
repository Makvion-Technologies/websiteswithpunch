"use client";

import { useEffect, useSyncExternalStore } from "react";
import { countPendingSites, rememberPendingSite } from "@/lib/pending-site";

const noop = () => () => {};

/** Shown when signup was opened from a check (?site=): the dashboard opens it ready to add. */
export function PendingSiteNote({ host }: { host: string }) {
  useEffect(() => {
    rememberPendingSite({ name: host, url: `https://${host}` });
  }, [host]);
  // A list from the bulk checker waits in localStorage; 0 on the server and first paint (no mismatch).
  const listed = useSyncExternalStore(noop, countPendingSites, () => 0);
  const more = Math.max(0, listed - 1);
  return (
    <p className="mb-6 border border-rule bg-accent-soft px-3 py-2 text-sm text-ink">
      {more ? (
        <>
          After you sign up, <span className="font-medium">{host}</span> and {more} more site{more === 1 ? "" : "s"} are added to your dashboard, up to your plan&apos;s limit.
        </>
      ) : (
        <>
          After you sign up, <span className="font-medium">{host}</span> is ready to add on your dashboard.
        </>
      )}
    </p>
  );
}
