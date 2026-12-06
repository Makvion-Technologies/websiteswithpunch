"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { IconGlobe, IconLock, IconPulse } from "@/components/marketing/icons";
import { queryFromSearch } from "@/lib/tools/auto-check";

export const TOOLS = [
  { href: "/tools/ssl-checker", short: "SSL checker", Icon: IconLock },
  { href: "/tools/domain-expiry-checker", short: "Domain expiry", Icon: IconGlobe },
  { href: "/tools/website-down-checker", short: "Website down", Icon: IconPulse },
] as const;

/** What the visitor typed (or the ?q= already in the address bar), so switching tools keeps the domain. */
function carriedDomain(): string {
  const typed = document.querySelector<HTMLInputElement | HTMLTextAreaElement>('form [name="q"]')?.value.trim() ?? "";
  // The bulk checker holds a list: carry its first domain.
  const first = (v: string) => v.split(/[\s,;]+/)[0] ?? "";
  return first(typed || queryFromSearch(window.location.search)).slice(0, 300);
}

/**
 * Pick-a-tool row shared by the tool pages: the current tool is highlighted, the others are links.
 * Links are plain (crawlable, work without JS); a normal click carries the domain over in ?q= and
 * the next tool runs it straight away.
 */
export function ToolSwitcher({ current }: { current: string }) {
  const router = useRouter();
  function go(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const q = carriedDomain();
    if (!q) return;
    e.preventDefault();
    router.push(`${href}?q=${encodeURIComponent(q)}`);
  }
  return (
    <nav aria-label="Free tools" className="grid grid-cols-3 border border-rule bg-surface text-xs sm:text-sm">
      {TOOLS.map(({ href, short, Icon }) => {
        const on = href === current;
        return (
          <Link
            key={href}
            href={href}
            onClick={on ? undefined : (e) => go(e, href)}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-10 items-center justify-center gap-1.5 px-2 text-center font-medium transition-colors [&+&]:border-l [&+&]:border-rule ${
              on ? "bg-accent text-white" : "text-muted hover:bg-bg hover:text-ink"
            }`}
          >
            <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
            {short}
          </Link>
        );
      })}
    </nav>
  );
}
