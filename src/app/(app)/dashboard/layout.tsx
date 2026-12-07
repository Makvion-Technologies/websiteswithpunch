import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { recordSessionStart, SESSION_COOKIE } from "@/lib/activity/record";
import { NO_INDEX } from "@/lib/site-config";
import { getSession } from "@/lib/auth";
import { PendingSitePickup } from "@/components/PendingSitePickup";

export const metadata: Metadata = { robots: NO_INDEX };

/**
 * Auth gate for /dashboard. The shared sidebar shell lives in the parent (app) layout so it also
 * wraps /profile, /plan and the signed-in /referrals view.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (session.user.verified === false) redirect("/verify-email");
  // New browser session (the proxy sets the session cookie on this response): record "last
  // active" once, after the page is sent. Later dashboard requests in the session write nothing.
  if (!(await cookies()).has(SESSION_COOKIE)) {
    const h = new Headers(await headers());
    const id = session.user.id;
    after(() => recordSessionStart(id, h, "session").catch((e) => console.warn("[activity] session record failed", e)));
  }
  return <PendingSitePickup>{children}</PendingSitePickup>;
}
