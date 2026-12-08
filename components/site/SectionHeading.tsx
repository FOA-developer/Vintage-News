import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Newspaper-style block heading: green label on a rule, with an optional "View All" link. */
export function SectionHeading({
  title,
  href,
  as: Tag = "h2",
  id,
}: {
  title: string;
  href?: string;
  as?: "h1" | "h2";
  id?: string;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 border-b-2 border-brand-green">
      <Tag
        id={id}
        className="-mb-[2px] bg-brand-green px-3 py-1.5 font-sans text-[13px] font-bold tracking-[0.12em] text-white uppercase sm:text-sm"
      >
        {href ? <Link href={href}>{title}</Link> : title}
      </Tag>
      {href && (
        <Link
          href={href}
          className="mb-1.5 inline-flex min-h-8 items-center gap-0.5 text-[13px] font-semibold text-brand-green hover:text-brand-green-bright"
        >
          View All
          <span className="sr-only"> {title} news</span>
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
