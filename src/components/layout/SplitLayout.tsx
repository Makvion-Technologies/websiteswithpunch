import type { ReactNode } from "react";
import { FRAME, SPLIT } from "./frame";

/**
 * Two-column page body: the main column (tool, article, FAQ) capped at 720px, and a sidebar of
 * related links and a small CTA. The sidebar stacks under the main column on phones and tablets.
 */
export function SplitLayout({
  children,
  aside,
  className = "pb-20 pt-8 sm:pt-12",
  sticky = true,
  relative = false,
}: {
  children: ReactNode;
  aside: ReactNode;
  className?: string;
  sticky?: boolean;
  relative?: boolean;
}) {
  // Signed-in /tools pages sit inside .app-shell (left dashboard rail). The marketing rail
  // would be squeezed into a ~100px column at 1280px, so it is hidden and this frame drops
  // its max width and extra padding; guests (no .app-shell) are unchanged.
  const signedIn =
    "[.app-shell_&]:max-w-none [.app-shell_&]:px-0 [.app-shell_&]:pt-0 [.app-shell_&]:pb-16";
  return (
    <div className={`${FRAME} ${relative ? "relative" : ""} ${className} ${signedIn}`}>
      <div className={`${SPLIT} [.app-shell_&]:grid-cols-1`}>
        <div className="min-w-0">{children}</div>
        <aside aria-label="Related" className="min-w-0 [.app-shell_&]:hidden">
          <div className={`space-y-10 ${sticky ? "lg:sticky lg:top-24" : ""}`}>{aside}</div>
        </aside>
      </div>
    </div>
  );
}
