"use client";

import { useSession } from "next-auth/react";
import { useSyncExternalStore, type ReactNode } from "react";
import { HEARTBEATS } from "@/lib/heartbeats/config";
import { useLayoutShape } from "@/components/skeleton/shape";
import { dashNav } from "./nav-items";
import { DashMobileNav } from "./DashMobileNav";
import { DashSidebar } from "./DashSidebar";

const PLAN_NAME = { free: "Free", starter: "Starter", pro: "Pro", business: "Business" } as const;

const subscribe = () => () => {};
const readHint = () => {
  const nav = document.documentElement.getAttribute("data-nav") ?? "";
  return nav.startsWith("u-") || nav === "a";
};

/**
 * Public /tools pages stay statically rendered. When a signed-in visitor opens one, this client
 * shell adds the same dashboard sidebar (and the phone tab bar) after mount, without putting a
 * session read in the layout that would make the pages dynamic.
 */
export function ToolsSignedInShell({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const hinted = useSyncExternalStore(subscribe, readHint, () => false);
  const shape = useLayoutShape();
  const show = status === "authenticated" || (status === "loading" && hinted);
  if (!show) return children;

  const groups = dashNav(HEARTBEATS);
  const noPlan = shape.plan === "free" && shape.limit === 0;
  const plan = {
    planName: noPlan ? "No plan" : PLAN_NAME[shape.plan],
    used: shape.active,
    limit: shape.limit,
    upgrade: shape.plan !== "business",
    noPlan,
  };
  return (
    <div data-app-shell className="app-shell mx-auto w-full px-4 sm:px-6 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:px-8 2xl:gap-10 2xl:px-10">
      <DashSidebar groups={groups} plan={plan} />
      <div className="min-w-0 py-6 lg:py-8">{children}</div>
      <DashMobileNav groups={groups} />
    </div>
  );
}
