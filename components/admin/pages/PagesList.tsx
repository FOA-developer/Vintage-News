"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Info, Loader2, Search } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { customizeDefaultPage, pagesAction } from "@/lib/pages/actions";
import { PAGE_VIEWS, type PageRow, type PageView } from "@/lib/pages/types";
import { Notice } from "@/components/admin/ui/Notice";
import { Pagination } from "@/components/admin/ui/Pagination";
import { btnPrimary, btnSecondary, card, input, select, wpLink } from "@/components/admin/ui/styles";

type Props = {
  items: PageRow[];
  total: number;
  totalPages: number;
  page: number;
  view: PageView;
  s: string;
  counts: Record<PageView, number>;
  builtIn: { slug: string; title: string }[];
};

const VIEW_LABELS: Record<PageView, string> = { all: "All", publish: "Published", draft: "Drafts", trash: "Trash" };
type NoticeState = { type: "success" | "error"; text: string } | null;

const href = (view: PageView, s?: string) => {
  const p = new URLSearchParams();
  if (view !== "all") p.set("post_status", view);
  if (s) p.set("s", s);
  const qs = p.toString();
  return `/admin/pages${qs ? `?${qs}` : ""}`;
};

export function PagesList({ items, view, s, counts, builtIn, ...props }: Props) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const isTrash = view === "trash";

  const allSelected = items.length > 0 && items.every((p) => selected.includes(p.id));
  const toggle = (id: string) => setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]));

  const run = async (ids: string[], action: "trash" | "restore" | "delete") => {
    if (!ids.length) return setNotice({ type: "error", text: "Select one or more pages first." });
    if (
      action === "delete" &&
      !window.confirm(
        `Delete ${ids.length === 1 ? "this page" : `${ids.length} pages`} permanently? This can’t be undone.`,
      )
    )
      return;
    setBusy(action);
    const res = await pagesAction({ ids, action });
    setBusy(null);
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    const n = res.count;
    const what = n === 1 ? "1 page" : `${n} pages`;
    setNotice({
      type: "success",
      text:
        action === "trash"
          ? `${what} moved to the Trash.`
          : action === "restore"
            ? `${what} restored from the Trash as ${n === 1 ? "a draft" : "drafts"}.`
            : `${what} permanently deleted.`,
    });
    setSelected([]);
    setBulk("");
    startTransition(() => router.refresh());
  };

  const customize = async (slug: string) => {
    setBusy(`custom:${slug}`);
    const res = await customizeDefaultPage(slug);
    if (!res.ok) {
      setBusy(null);
      return setNotice({ type: "error", text: res.error });
    }
    router.push(`/admin/pages/${res.id}/edit`);
  };

  const statusLabel = (p: PageRow) => (p.status === "draft" ? " — Draft" : "");

  const actions = (p: PageRow, hover: boolean) => (
    <div
      className={`mt-1 flex flex-wrap items-center gap-x-1 text-[13px] ${hover ? "md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" : ""}`}
    >
      {isTrash ? (
        <>
          <button
            type="button"
            onClick={() => run([p.id], "restore")}
            className={`${wpLink} inline-flex min-h-9 items-center px-1`}
          >
            Restore
          </button>
          <span className="text-zinc-300">|</span>
          <button
            type="button"
            onClick={() => run([p.id], "delete")}
            className="inline-flex min-h-9 items-center px-1 text-wp-error hover:underline"
          >
            Delete Permanently
          </button>
        </>
      ) : (
        <>
          <Link href={`/admin/pages/${p.id}/edit`} className={`${wpLink} inline-flex min-h-9 items-center px-1`}>
            Edit
          </Link>
          <span className="text-zinc-300">|</span>
          <button
            type="button"
            onClick={() => run([p.id], "trash")}
            className="inline-flex min-h-9 items-center px-1 text-wp-error hover:underline"
          >
            Trash
          </button>
          {p.status === "publish" && (
            <>
              <span className="text-zinc-300">|</span>
              <a
                href={`/${p.slug}`}
                target="_blank"
                rel="noopener"
                className={`${wpLink} inline-flex min-h-9 items-center px-1`}
              >
                View
              </a>
            </>
          )}
        </>
      )}
    </div>
  );

  const titleCell = (p: PageRow) => (
    <p className="text-[15px] font-semibold">
      {isTrash ? (
        <span>{p.title}</span>
      ) : (
        <Link href={`/admin/pages/${p.id}/edit`} className="text-wp-link hover:underline">
          {p.title}
        </Link>
      )}
      <span className="font-semibold text-zinc-500">{statusLabel(p)}</span>
    </p>
  );

  const dateCell = (p: PageRow) => (
    <>
      <span className="text-zinc-500">{p.status === "publish" ? "Published" : "Last Modified"}</span>
      <br />
      {formatDate(p.updatedAt)}
    </>
  );

  return (
    <div className="space-y-4">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {!isTrash &&
        builtIn.map((b) => (
          <div
            key={b.slug}
            className="flex flex-col gap-3 rounded-xl border border-brand-gold/40 bg-brand-cream/40 p-4 sm:flex-row sm:items-center"
          >
            <Info className="size-5 shrink-0 text-brand-green" aria-hidden="true" />
            <p className="flex-1 text-[14.5px]">
              <strong>{b.title}</strong> is showing placeholder text on the site at{" "}
              <a href={`/${b.slug}`} target="_blank" rel="noopener" className={wpLink}>
                /{b.slug}
              </a>
              . Tap <strong>Edit {b.title}</strong> to replace it with your own words.
            </p>
            <button type="button" onClick={() => customize(b.slug)} disabled={busy !== null} className={btnPrimary}>
              {busy === `custom:${b.slug}` && <Loader2 className="size-4 animate-spin" />}
              Edit {b.title}
            </button>
          </div>
        ))}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter pages by status" className="-mx-1 overflow-x-auto">
          <ul className="flex gap-1 px-1 text-[14px] whitespace-nowrap">
            {PAGE_VIEWS.map((v) => {
              if (v !== "all" && counts[v] === 0 && view !== v) return null;
              const current = view === v;
              return (
                <li key={v}>
                  <Link
                    href={href(v, s)}
                    aria-current={current ? "page" : undefined}
                    className={`inline-flex min-h-10 items-center rounded-lg px-3 ${current ? "bg-brand-green/10 font-semibold text-brand-green" : "text-wp-link hover:bg-zinc-100"}`}
                  >
                    {VIEW_LABELS[v]} <span className="ml-1 text-zinc-600">({counts[v]})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Form action="/admin/pages" role="search" className="flex gap-2">
          {view !== "all" && <input type="hidden" name="post_status" value={view} />}
          <label htmlFor="page-search" className="sr-only">
            Search pages
          </label>
          <input
            id="page-search"
            type="search"
            name="s"
            defaultValue={s}
            placeholder="Page title"
            className={`${input} md:w-56`}
          />
          <button type="submit" className={btnSecondary}>
            <Search className="size-4 md:hidden" aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Search Pages</span>
          </button>
        </Form>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex gap-2">
          <label htmlFor="bulk-action" className="sr-only">
            Select bulk action
          </label>
          <select id="bulk-action" value={bulk} onChange={(e) => setBulk(e.target.value)} className={select}>
            <option value="">Bulk actions</option>
            {isTrash ? (
              <>
                <option value="restore">Restore</option>
                <option value="delete">Delete Permanently</option>
              </>
            ) : (
              <option value="trash">Move to Trash</option>
            )}
          </select>
          <button
            type="button"
            disabled={!bulk || busy !== null}
            onClick={() => run(selected, bulk as "trash" | "restore" | "delete")}
            className={btnSecondary}
          >
            Apply
          </button>
        </div>
        <Pagination
          action="/admin/pages"
          params={{ post_status: view === "all" ? undefined : view, s: s || undefined }}
          total={props.total}
          totalPages={props.totalPages}
          page={props.page}
        />
      </div>

      <div className={`${card} relative overflow-hidden`} aria-busy={refreshing || busy !== null}>
        {(refreshing || busy) && (
          <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-brand-green" aria-hidden="true" />
        )}
        {items.length === 0 ? (
          <p className="px-4 py-12 text-center text-[15px] text-muted">
            {s ? "No pages found." : isTrash ? "No pages found in Trash." : "No pages yet."}
          </p>
        ) : (
          <>
            <table className="hidden w-full border-collapse text-left text-[14px] md:table">
              <thead className="border-b border-admin-border bg-zinc-50/70 text-[13px] text-zinc-600">
                <tr>
                  <th scope="col" className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? [] : items.map((p) => p.id))}
                      aria-label="Select all"
                      className="size-[18px] accent-brand-green"
                    />
                  </th>
                  <th scope="col" className="py-3 pr-4 font-semibold">
                    Title
                  </th>
                  <th scope="col" className="w-44 py-3 pr-4 font-semibold">
                    Author
                  </th>
                  <th scope="col" className="w-44 py-3 pr-4 font-semibold">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr
                    key={p.id}
                    className={`group border-b border-admin-border align-top last:border-0 ${selected.includes(p.id) ? "bg-brand-green/[0.04]" : "hover:bg-zinc-50/60"}`}
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(p.id)}
                        onChange={() => toggle(p.id)}
                        aria-label={`Select “${p.title}”`}
                        className="size-[18px] accent-brand-green"
                      />
                    </td>
                    <td className="py-3.5 pr-4">
                      {titleCell(p)}
                      {actions(p, true)}
                    </td>
                    <td className="py-3.5 pr-4">{p.author || "—"}</td>
                    <td className="py-3.5 pr-4 text-[13.5px]">{dateCell(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="md:hidden">
              <label className="flex min-h-12 items-center gap-3 border-b border-admin-border bg-zinc-50/70 px-4 text-[13.5px] font-semibold text-zinc-600">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? [] : items.map((p) => p.id))}
                  className="size-6 accent-brand-green"
                />
                Select all
              </label>
              <ul>
                {items.map((p) => (
                  <li
                    key={p.id}
                    className={`flex gap-3 border-b border-admin-border px-4 py-3.5 last:border-0 ${selected.includes(p.id) ? "bg-brand-green/[0.04]" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={() => toggle(p.id)}
                      aria-label={`Select “${p.title}”`}
                      className="mt-1 size-6 shrink-0 accent-brand-green"
                    />
                    <div className="min-w-0 flex-1">
                      {titleCell(p)}
                      <p className="mt-1 text-[13px] text-muted">
                        /{p.slug} · {p.status === "publish" ? "Published" : "Modified"} {formatDate(p.updatedAt)}
                      </p>
                      {actions(p, false)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
