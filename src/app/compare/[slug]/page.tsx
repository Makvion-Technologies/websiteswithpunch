import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComparePage } from "@/components/compare/ComparePage";
import { COMPETITORS, getCompetitor } from "@/content/compare/competitors";
import { pageMeta } from "@/lib/seo-meta";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ slug: c.slug }));
}

type Params = { slug: string };

export async function generateMetadata(props: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await props.params;
  const c = getCompetitor(slug);
  if (!c) return { title: "Not found" };
  return pageMeta({ path: `/compare/${c.slug}`, title: c.title, description: c.description, og: `compare-${c.slug.replace(/-alternative$/, "")}` });
}

export default async function Page(props: { params: Promise<Params> }) {
  const { slug } = await props.params;
  const c = getCompetitor(slug);
  if (!c) notFound();
  return <ComparePage c={c} />;
}
