import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
  const [user, used] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true, dodoStatus: true, sitePackCount: true, pendingSitePackCount: true, pendingPackChangeAt: true, legacyFree: true, trialEndsAt: true, trialConvertedAt: true },
    }),
    prisma.site.count({ where: { userId: session.user.id, locked: false } }),
  ]);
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
