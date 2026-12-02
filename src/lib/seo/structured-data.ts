import { TOUR } from "@/components/marketing/tour-content";
import { SITE_URL } from "@/lib/site-config";

export type Crumb = { name: string; href: string };

const abs = (href: string) => (/^https?:\/\//.test(href) ? href : `${SITE_URL}${href}`);

/**
 * BreadcrumbList for Google. Every ListItem has a non-empty `name`, and `item` is an object that
 * repeats the name (`item.name`) next to the absolute URL (`item.@id`), so a parser that reads the
 * name from either place never reports "Unnamed item". Home is implied as the first crumb.
 */
export function breadcrumbList(items: Crumb[]) {
  const all: Crumb[] = [{ name: "Home", href: "/" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => {
      const name = c.name.replace(/\s+/g, " ").trim();
      if (!name) throw new Error(`Breadcrumb ${i + 1} (${c.href}) needs a name`);
      const url = abs(c.href);
      return {
        "@type": "ListItem",
        position: i + 1,
        name,
        item: { "@type": "WebPage", "@id": url, name },
      };
    }),
  };
}

/** The homepage tour as a VideoObject: name, description, thumbnailUrl, uploadDate (with a timezone) and contentUrl. */
export function tourVideoObject() {
  return {
    "@type": "VideoObject",
    "@id": `${SITE_URL}/#tour`,
    name: TOUR.name,
    description: TOUR.description,
    thumbnailUrl: [`${SITE_URL}${TOUR.posterJpg}`],
    contentUrl: `${SITE_URL}${TOUR.mp4}`,
    uploadDate: TOUR.uploadDate,
    duration: TOUR.isoDuration,
    inLanguage: "en",
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

