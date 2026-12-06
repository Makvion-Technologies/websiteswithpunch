import { IconGlobe, IconLock, IconPulse } from "@/components/marketing/icons";
import { ToolForm } from "@/components/tools/ToolForm";
import { StageChip, ToolStage } from "@/components/tools/ToolStage";
import { ToolSwitcher } from "@/components/tools/ToolSwitcher";
import type { ToolKind } from "@/components/tools/ToolResult";
import { SplitLayout } from "@/components/layout/SplitLayout";
import { TOOL_PROSE } from "@/components/layout/frame";
import { ToolRail } from "@/components/layout/ToolRail";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import { Article } from "./Article";
import { Breadcrumbs } from "./Breadcrumbs";
import { FaqBlock } from "./FaqBlock";
import { JsonLd } from "./JsonLd";
import type { ArticleSection, Faq } from "./types";

export type ToolContent = {
  path: string;
  title: string;
  description: string;
  h1: string;
  /** Short line above the checker. */
  tagline: string;
  intro: string;
  sections: ArticleSection[];
  faqs: Faq[];
  cta: string;
};

/** Skip layout and paint for the long explainer until it nears the screen (text stays in the HTML). */
const BELOW = "[content-visibility:auto] [contain-intrinsic-size:auto_900px]";

const ICONS = { ssl: IconLock, domain: IconGlobe, down: IconPulse } as const;

type Props = { content: ToolContent; kind: ToolKind; crumb: string; label: string; placeholder: string; button: string };

/** Free tool page: the checker on top, then a server-rendered explainer and FAQ; related links and a CTA in the sidebar. */
export function ToolPage({ content: c, kind, crumb, label, placeholder, button }: Props) {
  const Icon = ICONS[kind];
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
    <SplitLayout aside={<ToolRail current={c.path} cta={c.cta} />}>
      <JsonLd data={app} />
      <Breadcrumbs items={[{ name: "Free tools", href: "/tools" }, { name: crumb, href: c.path }]} />
      <h1 className="mt-6 font-display text-[1.75rem] font-medium leading-tight tracking-tight text-ink sm:text-4xl sm:leading-[1.1]">{c.h1}</h1>
      <p className="mt-2 text-base text-muted">{c.tagline}</p>
      <div className="mt-5">
        <ToolSwitcher current={c.path} />
      </div>
      <ToolStage className="mt-3" icon={<Icon className="h-4 w-4" />} title={crumb} badge={<StageChip>Free · no signup</StageChip>}>
        <ToolForm kind={kind} label={label} placeholder={placeholder} button={button} />
      </ToolStage>
      <p className={`mt-16 text-base leading-relaxed text-muted sm:text-lg ${TOOL_PROSE}`}>{c.intro}</p>
      <div className={`mt-12 ${BELOW} ${TOOL_PROSE}`}>
        <Article sections={c.sections} />
      </div>
      <div className={`mt-16 ${BELOW} ${TOOL_PROSE}`}>
        <FaqBlock faqs={c.faqs} />
      </div>
    </SplitLayout>
  );
}
