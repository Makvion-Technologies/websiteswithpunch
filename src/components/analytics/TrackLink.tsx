"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track } from "@/lib/analytics/track";

/** A Link that records cta_click (tag source=…) before navigating. Same look and behavior as Link. */
export function TrackLink({
  source,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { source: string }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        track("cta_click", { source });
        onClick?.(e);
      }}
    />
  );
}
