import type { PreviewSite } from "@/components/marketing/preview-data";
import type { Faq, RelatedLink } from "@/components/seo/types";
import type { RenewalRow } from "./panels";

export type UseCase = { who: string; title: string; body: string };
export type Step = { title: string; body: string };
export type PanelSpec =
  | { kind: "monitors"; sites: PreviewSite[]; plan: string; active: number; limit: number; label: string }
  | { kind: "renewals"; rows: RenewalRow[]; label: string };

/** Below-the-fold depth for feature and solution pages: use cases, a product panel, steps and links. */
export type Depth = {
  title: string;
  intro: string;
  useCases: UseCase[];
  panel: PanelSpec;
  stepsTitle: string;
  steps: Step[];
  compare: RelatedLink[];
  faqs: Faq[];
};
