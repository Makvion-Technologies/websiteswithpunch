import { IconPulse } from "@/components/marketing/icons";
import { Article } from "@/components/seo/Article";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { FaqBlock } from "@/components/seo/FaqBlock";
import { SplitLayout } from "@/components/layout/SplitLayout";
import { ToolRail } from "@/components/layout/ToolRail";
import { StageChip, ToolStage } from "@/components/tools/ToolStage";
import { siteCopy } from "@/content/is-down/copy";
import { relatedSites, type DownSite } from "@/content/is-down";
import { IsDownCheck } from "./IsDownCheck";
import { SiteGrid } from "./SiteGrid";

/** Skip layout and paint for the long sections until they near the screen (text stays in the HTML). */
const BELOW = "[content-visibility:auto] [contain-intrinsic-size:auto_700px]";

/** One statically generated “Is X down?” page: check button, guidance, FAQ, related sites; tools + CTA in the sidebar. */
export function IsDownPage({ site }: { site: DownSite }) {
  const c = siteCopy(site);
  const related = relatedSites(site.host, 9);
  return (
    <SplitLayout aside={<ToolRail current="/is-down" cta={c.cta} ctaTitle="Monitor your own site free" />}>
      <Breadcrumbs
        items={[
          { name: "Is a site down?", href: "/is-down" },
          { name: site.name, href: `/is-down/${site.host}` },
        ]}
      />
      <h1 className="mt-6 font-display text-[1.75rem] font-medium leading-tight tracking-tight text-ink sm:text-4xl sm:leading-[1.1]">
        {c.h1}
      </h1>
      <p className="mt-2 text-base text-muted">
        Live check from our server, so you can tell if it is down for everyone or just you.
      </p>
      <ToolStage
        className="mt-5"
        icon={<IconPulse className="h-4 w-4" />}
        title={site.host}
        badge={<StageChip>Free · no signup</StageChip>}
      >
        <IsDownCheck host={site.host} name={site.name} />
      </ToolStage>
      <p className="mt-16 text-base leading-relaxed text-muted sm:text-lg">{c.intro}</p>
      <div className={`mt-12 ${BELOW}`}>
        <Article sections={c.sections} />
      </div>
      <div className={`mt-16 ${BELOW}`}>
        <FaqBlock faqs={c.faqs} />
      </div>
      <div className={`mt-16 ${BELOW}`}>
        <SiteGrid sites={related} title={`Other ${site.catLabel.toLowerCase()} sites`} />
      </div>
    </SplitLayout>
  );
}
