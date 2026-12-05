import type { Faq } from "@/components/seo/types";

/** Rows shared by every comparison table, so the Websites With Punch column always comes from one place. */
export type RowKey = "free" | "price" | "interval" | "ssl" | "domain" | "status" | "alerts" | "types";

export const ROW_LABELS: Record<RowKey, string> = {
  free: "Free plan",
  price: "Paid plans",
  interval: "Check interval",
  ssl: "SSL expiry monitoring",
  domain: "Domain expiry monitoring",
  status: "Status pages",
  alerts: "Alert channels",
  types: "What it monitors",
};

export type Source = { label: string; url: string };

export type Competitor = {
  slug: string;
  /** Short product name used in copy: "UptimeRobot". */
  name: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  /** One line on the hub card. */
  summary: string;
  /** Hub matrix cells. */
  hub: { free: string; paid: string; interval: string; expiry: string };
  /** Table rows: the competitor's side only. Websites With Punch's side comes from wwp.ts. */
  rows: { key: RowKey; them: string }[];
  /** Replaces the table with a short checklist (for a product that no longer exists). */
  checklist?: { label: string; us: string }[];
  theyWin: string[];
  weWin: string[];
  pickThem: string;
  pickUs: string;
  /** Optional extra section(s) between the strengths and the FAQ. */
  extra?: { h: string; p: string[] }[];
  faqs: Faq[];
  sources: Source[];
};
