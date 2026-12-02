import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { loadAccount } from "@/lib/account-load";
import { getEffectivePlan, getUserEffectiveSiteLimit, planDisplayName } from "@/lib/plans";
import { HEARTBEATS } from "@/lib/heartbeats/config";
import { inTrial } from "@/lib/admin/plan-mix";
import { dashNav } from "@/components/dash/nav-items";
import { DashSidebar } from "@/components/dash/DashSidebar";
import { DashMobileNav } from "@/components/dash/DashMobileNav";

/**
 * Logged-in app shell: left rail on desktop, bottom tab bar on phones. Shared by /dashboard,
 * /profile, /plan and the signed-in /referrals view so the chrome stays mounted while pages change.
 */
export async function DashShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (session.user.verified === false) redirect("/verify-email");
  // Same memoised read the page itself uses (loadAccount), so opening /dashboard or /plan runs
  // one user + sites round trip for shell and page together instead of two.
  const { user, sites } = await loadAccount(session.user.id);
  const used = sites.filter((s) => !s.locked).length;
  if (!user) redirect("/login");
  const plan = getEffectivePlan(user.plan, user.dodoStatus);
  // legacyFree: "free" is the 1-site Free plan only for accounts from before paid-only pricing;
  // newer accounts without a subscription have no plan and 0 sites.
  const limit = getUserEffectiveSiteLimit(plan, user.sitePackCount, user.pendingSitePackCount, user.pendingPackChangeAt, user.legacyFree);
  const blocks = plan === "business" ? (user.sitePackCount ?? 0) : 0;
  const noPlan = plan === "free" && !user.legacyFree;
  const trial = plan === "starter" && inTrial(user);
  const groups = dashNav(HEARTBEATS);
  return (
    <div data-app-shell className="app-shell mx-auto w-full px-4 sm:px-6 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:px-8 2xl:gap-10 2xl:px-10">
      <DashSidebar groups={groups} plan={{ planName: planDisplayName(plan, blocks, user.legacyFree), used, limit, upgrade: plan !== "business", noPlan, trial }} />
      <div className="min-w-0 py-6 lg:py-8">{children}</div>
      <DashMobileNav groups={groups} />
    </div>
  );
}
