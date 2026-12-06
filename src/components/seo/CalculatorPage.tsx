import { IconChart } from "@/components/marketing/icons";
import { SlaCalculator } from "@/components/tools/SlaCalculator";
import { SlaTable } from "@/components/tools/SlaTable";
import { StageChip, ToolStage } from "@/components/tools/ToolStage";
import { ToolSwitcher } from "@/components/tools/ToolSwitcher";
import { SplitLayout } from "@/components/layout/SplitLayout";
import { TOOL_PROSE } from "@/components/layout/frame";
import { ToolRail } from "@/components/layout/ToolRail";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import type { ToolContent } from "./ToolPage";
import { Article } from "./Article";
import { Breadcrumbs } from "./Breadcrumbs";
import { FaqBlock } from "./FaqBlock";
import { JsonLd } from "./JsonLd";

const BELOW = "[content-visibility:auto] [contain-intrinsic-size:auto_900px]";

/** Free calculator page: the tool on top, then a server-rendered table, explainer and FAQ. */
export function CalculatorPage({ content: c }: { content: ToolContent }) {
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${c.h1} by ${SITE_NAME}`,
    url: `${SITE_URL}${c.path}`,
    description: c.description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
  return (
    <SplitLayout aside={<ToolRail current={c.path} cta={c.cta} ctaTitle="Know your real uptime" />}>
      <JsonLd data={app} />
      <Breadcrumbs items={[{ name: "Free tools", href: "/tools" }, { name: "Uptime calculator", href: c.path }]} />
      <h1 className="mt-6 font-display text-[1.75rem] font-medium leading-tight tracking-tight text-ink sm:text-4xl sm:leading-[1.1]">{c.h1}</h1>
      <p className="mt-2 text-base text-muted">{c.tagline}</p>
      <div className="mt-5">
        <ToolSwitcher current={c.path} />
      </div>
      <ToolStage className="mt-3" icon={<IconChart className="h-4 w-4" />} title="Uptime calculator" badge={<StageChip>Free · no signup</StageChip>}>
        <SlaCalculator ctaBody={c.cta} />
      </ToolStage>
      <p className={`mt-16 text-base leading-relaxed text-muted sm:text-lg ${TOOL_PROSE}`}>{c.intro}</p>
      <div className={`${BELOW} ${TOOL_PROSE}`}>
        <SlaTable />
      </div>
      <div className={`mt-12 ${BELOW} ${TOOL_PROSE}`}>
        <Article sections={c.sections} />
      </div>
      <div className={`mt-16 ${BELOW} ${TOOL_PROSE}`}>
        <FaqBlock faqs={c.faqs} />
      </div>
    </SplitLayout>
  );
}
