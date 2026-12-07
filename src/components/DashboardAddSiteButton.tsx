"use client";

import Link from "next/link";
import { useState } from "react";
import { AddSiteModal } from "@/components/AddSiteModal";

export function DashboardAddSiteButton({
  atLimit,
  label = "Add site",
  variant = "ink",
}: {
  atLimit: boolean;
  label?: string;
  variant?: "ink" | "accent";
}) {
  const [open, setOpen] = useState(false);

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
      <AddSiteModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
