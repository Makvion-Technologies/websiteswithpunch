import { SolutionPage } from "@/components/seo/SolutionPage";
import { shopify as c } from "@/content/solutions";
import { pageMeta } from "@/lib/seo-meta";

export const metadata = pageMeta({ ...c, og: "shopify-monitoring" });
export const dynamic = "force-static";

export default function Page() {
  return <SolutionPage c={c} />;
}
