import { safeHttpUrl } from "@/lib/tools/cross-links";

/** "example.com/path" for a full URL, so the link text stays short. */
function shown(href: string): string {
  const u = new URL(href);
  const rest = `${u.pathname === "/" ? "" : u.pathname}${u.search}`;
  return `${u.host}${rest}`;
}

/** A URL the checker reported, as a real link in a new tab. Non-http(s) values render as plain text. */
export function ExternalLink({ url }: { url: unknown }) {
  const href = safeHttpUrl(url);
  if (!href) return <>{typeof url === "string" && url ? url : "—"}</>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 break-all text-accent underline-offset-4 hover:underline focus-visible:underline dark:text-accent"
    >
      <span className="min-w-0">{shown(href)}</span>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6.5 3.5H4A1.5 1.5 0 0 0 2.5 5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V9.5M9.5 2.5h4v4M13.5 2.5 7.5 8.5" />
      </svg>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
