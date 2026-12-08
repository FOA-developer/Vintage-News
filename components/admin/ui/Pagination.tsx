import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

/**
 * WordPress-style "N items  « ‹ [ 2 ] of 9 › »" pagination for admin lists.
 * `params` are the current filters, kept when moving between pages.
 */
export function Pagination({
  action,
  params,
  total,
  totalPages,
  page,
}: {
  action: string;
  params: Record<string, string | undefined>;
  total: number;
  totalPages: number;
  page: number;
}) {
  const href = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
    if (n > 1) p.set("paged", String(n));
    const qs = p.toString();
    return `${action}${qs ? `?${qs}` : ""}`;
  };
  const pageBtn =
    "inline-flex size-10 items-center justify-center rounded-lg border border-admin-border bg-white text-zinc-700 hover:border-zinc-300 hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-40";

  return (
    <div className="ml-auto flex flex-wrap items-center gap-2 text-[13.5px]">
      <span className="text-muted tabular-nums">
        {total} item{total === 1 ? "" : "s"}
      </span>
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <Link href={href(1)} aria-label="First page" aria-disabled={page <= 1} className={pageBtn}>
            <ChevronsLeft className="size-4" />
          </Link>
          <Link href={href(page - 1)} aria-label="Previous page" aria-disabled={page <= 1} className={pageBtn}>
            <ChevronLeft className="size-4" />
          </Link>
          <Form action={action} className="flex items-center gap-1.5 px-1">
            {Object.entries(params).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
            <input
              key={page}
              aria-label="Current page"
              name="paged"
              type="number"
              min={1}
              max={totalPages}
              defaultValue={page}
              inputMode="numeric"
              className="h-10 w-14 rounded-lg border border-zinc-300 text-center text-base tabular-nums outline-none focus:border-brand-green sm:text-sm"
            />
            <span className="text-muted">of {totalPages}</span>
          </Form>
          <Link href={href(page + 1)} aria-label="Next page" aria-disabled={page >= totalPages} className={pageBtn}>
            <ChevronRight className="size-4" />
          </Link>
          <Link href={href(totalPages)} aria-label="Last page" aria-disabled={page >= totalPages} className={pageBtn}>
            <ChevronsRight className="size-4" />
          </Link>
        </nav>
      )}
    </div>
  );
}
