import type { Metadata } from "next";
import Link from "next/link";
import { ErrorPanel, errorButtonClass } from "@/components/ErrorPanel";
import { NO_INDEX } from "@/lib/site-config";

export const metadata: Metadata = { title: "Page not found", robots: NO_INDEX };

const TOOLS = [
  { href: "/tools/website-down-checker", label: "Is a site down?" },
  { href: "/tools/ssl-checker", label: "SSL checker" },
  { href: "/tools/domain-expiry-checker", label: "Domain expiry" },
];

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col">
      <ErrorPanel
        label="404"
        title="We couldn't find that page"
        action={
          <Link href="/tools" className={errorButtonClass}>
            Free website tools
          </Link>
        }
      >
        <p>The link may be old or mistyped. Try one of the free checkers, or head back home.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="inline-flex min-h-9 items-center border border-rule px-3 text-sm font-medium text-ink hover:border-accent hover:text-accent"
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </ErrorPanel>
    </div>
  );
}
