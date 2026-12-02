import type { ToolKind } from "@/components/tools/ToolResult";

const PATH: Record<ToolKind, string> = {
  down: "/tools/website-down-checker",
  ssl: "/tools/ssl-checker",
  domain: "/tools/domain-expiry-checker",
};

const SHORT: Record<ToolKind, string> = { down: "Website status", ssl: "SSL certificate", domain: "Domain expiry" };

/** Page of one free tool, with the checked domain in ?q= so it opens pre-filled and runs. */
export function toolHref(kind: ToolKind, host?: string | null): string {
  const q = (host ?? "").trim().slice(0, 300);
  return q ? `${PATH[kind]}?q=${encodeURIComponent(q)}` : PATH[kind];
}

/** The two other checks for the same domain, shown under a result. */
export function otherChecks(kind: ToolKind, host: string): { kind: ToolKind; label: string; href: string }[] {
  return (["down", "ssl", "domain"] as const)
    .filter((k) => k !== kind)
    .map((k) => ({ kind: k, label: SHORT[k], href: toolHref(k, host) }));
}

/** Link target for a URL the checker reports. Only http(s) is ever linked; anything else is plain text. */
export function safeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2048) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}
