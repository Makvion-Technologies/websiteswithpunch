import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashShell } from "@/components/dash/DashShell";

/**
 * Shared chrome for logged-in app pages (/dashboard, /profile, /plan, and /referrals when signed
 * in). Stays mounted across those routes so the sidebar does not flash or drop away.
 *
 * /referrals is also a public marketing page: signed-out visitors get the children with no shell.
 * /dashboard, /profile and /plan still redirect to /login from their own layouts.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session?.user?.verified === false) redirect("/verify-email");
  if (!session?.user) return children;
  return <DashShell>{children}</DashShell>;
}
