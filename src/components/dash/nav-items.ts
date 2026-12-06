import { TOOL_LINKS } from "@/content/links";
import type { DashIconName } from "./icons";

export type DashNavItem = { href: string; label: string; icon: DashIconName; /** Exact match only (no sub-paths). */ exact?: boolean; /** Extra path prefixes that count as this item. */ also?: string[] };
export type DashNavGroup = { label: string; items: DashNavItem[] };

/** Per-tool icons for the signed-in sidebar; unknown tools fall back to the generic tools mark. */
const TOOL_ICON: Record<string, DashIconName> = {
  "/tools/website-down-checker": "tool-down",
  "/tools/ssl-checker": "tool-ssl",
  "/tools/domain-expiry-checker": "tool-domain",
  "/tools/uptime-calculator": "tool-sla",
  "/tools/bulk-ssl-domain-checker": "tool-bulk",
};

function toolNavItems(): DashNavItem[] {
  return TOOL_LINKS.map((l) => ({ href: l.href, label: l.title, icon: TOOL_ICON[l.href] ?? "tools", exact: true }));
}

/** Dashboard information architecture (see /workspace/plans/dashboard-ux-research.md). */
export function dashNav(heartbeats: boolean): DashNavGroup[] {
  return [
    {
      label: "Monitor",
      items: [
        { href: "/dashboard", label: "Overview", icon: "overview", exact: true },
        { href: "/dashboard/monitors", label: "Monitors", icon: "monitors", also: ["/dashboard/sites"] },
        ...(heartbeats ? [{ href: "/dashboard/cron-jobs", label: "Cron jobs", icon: "cron" as const }] : []),
        { href: "/dashboard/expiry", label: "Expiry calendar", icon: "calendar" },
      ],
    },
    {
      label: "Share & alert",
      items: [
        { href: "/dashboard/status-pages", label: "Status pages", icon: "status" },
        { href: "/dashboard/alerts", label: "Alerts & integrations", icon: "alerts" },
        { href: "/dashboard/reports", label: "Weekly report", icon: "report" },
      ],
    },
    {
      label: "Free tools",
      items: toolNavItems(),
    },
    {
      label: "Account",
      items: [
        { href: "/dashboard/settings", label: "Settings", icon: "settings" },
        { href: "/profile", label: "Profile", icon: "profile", exact: true },
        { href: "/plan", label: "My plan", icon: "plan", exact: true },
        { href: "/referrals", label: "Referrals", icon: "referrals", exact: true },
      ],
    },
  ];
}

/** Bottom bar on phones: four destinations plus More. */
export const MOBILE_PRIMARY = ["/dashboard", "/dashboard/monitors", "/dashboard/alerts", "/dashboard/status-pages"];
export const MOBILE_SHORT: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/monitors": "Monitors",
  "/dashboard/alerts": "Alerts",
  "/dashboard/status-pages": "Status",
};

export function isActive(item: DashNavItem, path: string): boolean {
  const p = path.length > 1 ? path.replace(/\/$/, "") : path;
  const hit = (base: string) => p === base || p.startsWith(`${base}/`);
  if (item.exact) return p === item.href;
  return hit(item.href) || (item.also ?? []).some(hit);
}
