"use client";

import { useEffect, useRef } from "react";
import { track, type FunnelEvent, type Tags } from "@/lib/analytics/track";

/** Fires one funnel event when the page mounts. Renders nothing. */
export function TrackView({ event, tags }: { event: FunnelEvent; tags?: Tags }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track(event, tags);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
