import { SolutionPage } from "@/components/seo/SolutionPage";
import { freelancers as c } from "@/content/solutions";
import { pageMeta } from "@/lib/seo-meta";

export const metadata = pageMeta({ ...c, og: "for-freelancers" });
export const dynamic = "force-static";

export default function Page() {
  return <SolutionPage c={c} />;
}
