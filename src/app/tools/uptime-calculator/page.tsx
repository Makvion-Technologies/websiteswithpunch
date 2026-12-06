import { CalculatorPage } from "@/components/seo/CalculatorPage";
import { slaCalculator as c } from "@/content/tools/uptime-calculator";
import { pageMeta } from "@/lib/seo-meta";

export const metadata = pageMeta({ ...c, og: "uptime-calculator" });
export const dynamic = "force-static";

export default function Page() {
  return <CalculatorPage content={c} />;
}
