import { Article } from "@/components/seo/Article";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqBlock } from "@/components/seo/FaqBlock";
import { JsonLd } from "@/components/seo/JsonLd";
import { SplitLayout } from "@/components/layout/SplitLayout";
import { TOOL_PROSE } from "@/components/layout/frame";
import { ToolRail } from "@/components/layout/ToolRail";
import { BulkChecker } from "@/components/tools/BulkChecker";
import { ToolSwitcher } from "@/components/tools/ToolSwitcher";
import { bulkChecker as c } from "@/content/tools/bulk-checker";
import { pageMeta } from "@/lib/seo-meta";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export const metadata = pageMeta({ ...c, og: "bulk-ssl-domain-checker" });
export const dynamic = "force-static";

/** Skip layout and paint for the long explainer until it nears the screen (text stays in the HTML). */
const BELOW = "[content-visibility:auto] [contain-intrinsic-size:auto_900px]";

/** Same layout as the single-domain tool pages: the checker on top, the explainer and FAQ below. */
export default function Page() {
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
      <Breadcrumbs items={[{ name: "Free tools", href: "/tools" }, { name: "Bulk SSL & domain checker", href: c.path }]} />
      <h1 className="mt-6 font-display text-[1.75rem] font-medium leading-tight tracking-tight text-ink sm:text-4xl sm:leading-[1.1]">{c.h1}</h1>
      <p className="mt-2 text-base text-muted">{c.tagline}</p>
      <div className="mt-5">
        <ToolSwitcher current={c.path} />
      </div>
      <BulkChecker />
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
