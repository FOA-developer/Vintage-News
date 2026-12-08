import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** "‹ Prev  1 … 4 5 6 … 20  Next ›" for archives and search (page 1 has no ?page=). */
export function SitePagination({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages = new Set([1, totalPages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= totalPages));
  const list = [...pages].sort((a, b) => a - b);
  const box = "inline-flex h-11 min-w-11 items-center justify-center rounded-sm border px-3 text-[14px] font-semibold";
  return (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          rel="prev"
          className={`${box} border-zinc-300 text-ink hover:border-brand-green hover:text-brand-green`}
        >
          <ChevronLeft className="mr-0.5 size-4" /> Prev
        </Link>
      )}
      {list.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - list[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          {n === page ? (
            <span aria-current="page" className={`${box} border-brand-green bg-brand-green text-white`}>
              {n}
            </span>
          ) : (
            <Link
              href={href(n)}
              className={`${box} border-zinc-300 text-ink hover:border-brand-green hover:text-brand-green`}
            >
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < totalPages && (
        <Link
          href={href(page + 1)}
          rel="next"
          className={`${box} border-zinc-300 text-ink hover:border-brand-green hover:text-brand-green`}
        >
          Next <ChevronRight className="ml-0.5 size-4" />
        </Link>
      )}
    </nav>
  );
}
