import Link from "next/link";
import { breadcrumbList, type Crumb } from "@/lib/seo/structured-data";
import { JsonLd } from "./JsonLd";

export type { Crumb };

/** Visible breadcrumb trail plus matching BreadcrumbList structured data. Home is implied. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  const data = breadcrumbList(items);
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted">
      <JsonLd data={data} />
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {all.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === all.length - 1 ? (
              <span aria-current="page" className="text-ink">{c.name}</span>
            ) : (
              <Link href={c.href} className="-my-3 inline-block py-3 hover:text-ink hover:underline">{c.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
