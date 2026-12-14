"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, Search, Star, Zap } from "lucide-react";
import { bulkPosts, emptyTrash, type BulkInput } from "@/lib/posts/actions";
import { formatListDate, formatMonthKey } from "@/lib/dates";
import { POSTS_PER_PAGE_COOKIE, type CategoryOption, type ListView, type PostListItem } from "@/lib/posts/types";
import { postPath, postUrl } from "@/lib/posts/url";
import { useScreenOption } from "@/lib/admin/use-screen-option";
import { Notice } from "@/components/admin/ui/Notice";
import { Pagination as SharedPagination } from "@/components/admin/ui/Pagination";
import { btnPrimary, btnSecondary, card, input, label, select, wpLink } from "@/components/admin/ui/styles";
import { CategoryChecklist, QuickEdit } from "./QuickEdit";
import { ShareAction } from "./ShareAction";

const COLUMNS = [
  { id: "author", label: "Author" },
  { id: "categories", label: "Categories" },
  { id: "tags", label: "Tags" },
  { id: "date", label: "Date" },
] as const;
type ColumnId = (typeof COLUMNS)[number]["id"];
const useColumns = () =>
  useScreenOption<Record<ColumnId, boolean>>("posts.columns", {
    author: true,
    categories: true,
    tags: true,
    date: true,
  });

type Query = { view: ListView; s?: string; cat?: string; tag?: string; m?: string; author?: string };

type Props = {
  items: PostListItem[];
  total: number;
  totalPages: number;
  page: number;
  query: Query;
  counts: Record<ListView, number>;
  months: string[];
  categories: CategoryOption[];
  canEditOthers: boolean;
  canPublish: boolean;
  trashedIds?: string[];
  tagName?: string;
  authorName?: string;
};

const VIEW_LABELS: Record<ListView, string> = {
  all: "All",
  mine: "Mine",
  publish: "Published",
  future: "Scheduled",
  draft: "Drafts",
  pending: "Pending",
  trash: "Trash",
};

function buildHref(q: Query, extra: Record<string, string | number | undefined> = {}) {
  const p = new URLSearchParams();
  if (q.view !== "all") p.set("post_status", q.view);
  if (q.s) p.set("s", q.s);
  if (q.cat) p.set("cat", q.cat);
  if (q.tag) p.set("tag", q.tag);
  if (q.m) p.set("m", q.m);
  if (q.author) p.set("author", q.author);
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== "") p.set(k, String(v));
  const qs = p.toString();
  return `/admin/posts${qs ? `?${qs}` : ""}`;
}

type NoticeState = { type: "success" | "error"; text: string; undoIds?: string[] } | null;
const plural = (n: number) => `${n} post${n === 1 ? "" : "s"}`;

export function PostsList(props: Props) {
  const { items, query } = props;
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(
    props.trashedIds?.length
      ? { type: "success", text: `${plural(props.trashedIds.length)} moved to the Trash.`, undoIds: props.trashedIds }
      : null,
  );
  const [columns] = useColumns();
  const isTrash = query.view === "trash";

  const refresh = () => startTransition(() => router.refresh());

  async function run(input: BulkInput, describe: (done: number) => string, undo = false) {
    setBusy(true);
    const res = await bulkPosts(input).catch(() => ({
      ok: false as const,
      error: "Something went wrong. Check your connection.",
    }));
    setBusy(false);
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    const skippedText = res.skipped ? ` ${plural(res.skipped)} skipped (not allowed).` : "";
    setNotice({ type: "success", text: describe(res.done) + skippedText, undoIds: undo ? res.ids : undefined });
    setSelected([]);
    setQuickEditId(null);
    setBulkEditOpen(false);
    refresh();
  }

  const trash = (ids: string[]) => run({ ids, action: "trash" }, (n) => `${plural(n)} moved to the Trash.`, true);
  const restore = (ids: string[]) => run({ ids, action: "restore" }, (n) => `${plural(n)} restored from the Trash.`);
  const approve = (ids: string[]) =>
    run(
      {
        ids,
        action: "edit",
        edit: { status: "publish", addCategories: [], addTags: [], featured: null, breaking: null },
      },
      (n) =>
        n === 1 ? "Post approved and published. It’s now live on the site." : `${n} posts approved and published.`,
    );
  const destroy = (ids: string[]) => {
    if (!window.confirm(`Delete ${plural(ids.length)} permanently? This can't be undone.`)) return;
    void run({ ids, action: "delete" }, (n) => `${plural(n)} permanently deleted.`);
  };

  const applyBulk = () => {
    if (!selected.length) return setNotice({ type: "error", text: "Select one or more posts first." });
    if (bulkAction === "edit") return setBulkEditOpen(true);
    if (bulkAction === "trash") return void trash(selected);
    if (bulkAction === "restore") return void restore(selected);
    if (bulkAction === "delete") return destroy(selected);
  };

  const allSelected = items.length > 0 && items.every((i) => selected.includes(i.id));
  const toggleAll = () => setSelected(allSelected ? [] : items.map((i) => i.id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const quickEdit = (p: PostListItem, layout: "table" | "card") => (
    <QuickEdit
      layout={layout}
      post={p}
      categories={props.categories}
      canPublish={props.canPublish}
      onCancel={() => setQuickEditId(null)}
      onSaved={() => {
        setQuickEditId(null);
        setNotice({ type: "success", text: "Post updated." });
        refresh();
      }}
    />
  );
  const rowActions = (p: PostListItem, hoverOnly: boolean) => (
    <RowActions
      post={p}
      isTrash={isTrash}
      hoverOnly={hoverOnly}
      onQuickEdit={() => setQuickEditId(p.id)}
      onApprove={props.canPublish && p.status === "pending" ? () => void approve([p.id]) : undefined}
      onTrash={() => void trash([p.id])}
      onRestore={() => void restore([p.id])}
      onDelete={() => destroy([p.id])}
    />
  );
  const filtered = !!(query.s || query.cat || query.tag || query.m || query.author);

  return (
    <div className="space-y-4">
      {notice && (
        <Notice
          type={notice.type}
          onDismiss={() => setNotice(null)}
          action={
            notice.undoIds?.length ? (
              <button type="button" onClick={() => void restore(notice.undoIds!)} className={`${wpLink} font-semibold`}>
                Undo
              </button>
            ) : null
          }
        >
          {notice.text}
        </Notice>
      )}

      {/* Status links */}
      <nav aria-label="Filter posts by status" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-1.5 whitespace-nowrap">
          {(Object.keys(VIEW_LABELS) as ListView[])
            .filter(
              (v) => v === "all" || (v === "mine" ? props.canEditOthers && props.counts.mine > 0 : props.counts[v] > 0),
            )
            .map((v) => {
              const current = query.view === v;
              return (
                <li key={v}>
                  <Link
                    href={buildHref({ view: v })}
                    aria-current={current ? "page" : undefined}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] transition ${
                      current
                        ? "border-brand-green bg-brand-green text-white"
                        : "border-admin-border bg-white text-zinc-700 hover:border-zinc-300 hover:text-ink"
                    }`}
                  >
                    {VIEW_LABELS[v]}
                    <span className={`tabular-nums ${current ? "text-white/80" : "text-muted"}`}>
                      ({props.counts[v]})
                    </span>
                  </Link>
                </li>
              );
            })}
        </ul>
      </nav>

      {/* Search */}
      <Form action="/admin/posts" role="search" className="flex gap-2 sm:max-w-md">
        {query.view !== "all" && <input type="hidden" name="post_status" value={query.view} />}
        <label htmlFor="post-search-input" className="sr-only">
          Search Posts
        </label>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            id="post-search-input"
            type="search"
            name="s"
            defaultValue={query.s}
            placeholder="Search posts by title"
            className={`${input} pl-9`}
          />
        </div>
        <button type="submit" className={btnSecondary}>
          Search Posts
        </button>
      </Form>
      {query.s && (
        <p className="text-[14px] text-muted">
          Search results for: <strong className="text-ink">“{query.s}”</strong>{" "}
          <Link href={buildHref({ ...query, s: undefined })} className={wpLink}>
            Clear search
          </Link>
        </p>
      )}

      {query.tag && (
        <p className="text-[14px] text-muted">
          Showing posts tagged <strong className="text-ink">“{props.tagName ?? "this tag"}”</strong>{" "}
          <Link href={buildHref({ ...query, tag: undefined })} className={wpLink}>
            Show all tags
          </Link>
        </p>
      )}

      {query.author && (
        <p className="text-[14px] text-muted">
          Showing posts by <strong className="text-ink">{props.authorName ?? "this user"}</strong>{" "}
          <Link href={buildHref({ ...query, author: undefined })} className={wpLink}>
            Show all authors
          </Link>
        </p>
      )}

      {/* Bulk actions + filters + pagination */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex gap-2">
          <label htmlFor="bulk-action" className="sr-only">
            Select bulk action
          </label>
          <select
            id="bulk-action"
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className={select}
          >
            <option value="">Bulk actions</option>
            {isTrash ? (
              <>
                <option value="restore">Restore</option>
                <option value="delete">Delete Permanently</option>
              </>
            ) : (
              <>
                <option value="edit">Edit</option>
                <option value="trash">Move to Trash</option>
              </>
            )}
          </select>
          <button type="button" onClick={applyBulk} disabled={!bulkAction || busy} className={btnSecondary}>
            Apply
          </button>
        </div>

        <Form action="/admin/posts" className="flex flex-wrap gap-2">
          {query.view !== "all" && <input type="hidden" name="post_status" value={query.view} />}
          {query.s && <input type="hidden" name="s" value={query.s} />}
          {query.tag && <input type="hidden" name="tag" value={query.tag} />}
          {query.author && <input type="hidden" name="author" value={query.author} />}
          <label htmlFor="filter-by-date" className="sr-only">
            Filter by date
          </label>
          <select id="filter-by-date" name="m" defaultValue={query.m ?? ""} className={select}>
            <option value="">All dates</option>
            {props.months.map((m) => (
              <option key={m} value={m}>
                {formatMonthKey(m)}
              </option>
            ))}
          </select>
          <label htmlFor="filter-by-category" className="sr-only">
            Filter by category
          </label>
          <select id="filter-by-category" name="cat" defaultValue={query.cat ?? ""} className={`${select} max-w-48`}>
            <option value="">All Categories</option>
            {props.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {"  ".repeat(c.depth)}
                {c.name}
              </option>
            ))}
          </select>
          <button type="submit" className={btnSecondary}>
            Filter
          </button>
        </Form>

        {isTrash && props.total > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm("Permanently delete everything in the Trash? This can't be undone.")) return;
              setBusy(true);
              const res = await emptyTrash().catch(() => null);
              setBusy(false);
              setNotice(
                res?.ok
                  ? { type: "success", text: `${plural(res.done)} permanently deleted.` }
                  : { type: "error", text: "Could not empty the Trash." },
              );
              refresh();
            }}
            className={`${btnSecondary} text-red-700`}
          >
            Empty Trash
          </button>
        )}

        <Pagination {...props} />
      </div>

      {bulkEditOpen && (
        <BulkEdit
          posts={items.filter((i) => selected.includes(i.id))}
          categories={props.categories}
          canPublish={props.canPublish}
          busy={busy}
          onRemove={(id) => setSelected((s) => s.filter((x) => x !== id))}
          onCancel={() => setBulkEditOpen(false)}
          onSubmit={(edit) => void run({ ids: selected, action: "edit", edit }, (n) => `${plural(n)} updated.`)}
        />
      )}

      {/* List */}
      <div className={`${card} relative overflow-hidden`} aria-busy={refreshing || busy}>
        {(refreshing || busy) && (
          <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-brand-green" aria-hidden="true" />
        )}

        {items.length === 0 ? (
          <p className="px-4 py-12 text-center text-[15px] text-muted">
            {isTrash ? "No posts found in Trash." : filtered ? "No posts found." : "No posts yet. "}
            {!isTrash && !filtered && (
              <Link href="/admin/posts/new" className={`${wpLink} font-semibold`}>
                Write your first post
              </Link>
            )}
          </p>
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full border-collapse text-left text-[14px] md:table">
              <thead className="border-b border-admin-border bg-zinc-50/70 text-[13px] text-zinc-600">
                <tr>
                  <th scope="col" className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all"
                      className="size-[18px] accent-brand-green"
                    />
                  </th>
                  <th scope="col" className="py-3 pr-4 font-semibold">
                    Title
                  </th>
                  {columns.author !== false && (
                    <th scope="col" className="w-36 py-3 pr-4 font-semibold">
                      Author
                    </th>
                  )}
                  {columns.categories !== false && (
                    <th scope="col" className="w-40 py-3 pr-4 font-semibold">
                      Categories
                    </th>
                  )}
                  {columns.tags !== false && (
                    <th scope="col" className="w-40 py-3 pr-4 font-semibold">
                      Tags
                    </th>
                  )}
                  {columns.date !== false && (
                    <th scope="col" className="w-44 py-3 pr-4 font-semibold">
                      Date
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((p) =>
                  quickEditId === p.id ? (
                    <tr key={p.id} className="border-b border-admin-border">
                      <td colSpan={6} className="p-0">
                        {quickEdit(p, "table")}
                      </td>
                    </tr>
                  ) : (
                    <tr
                      key={p.id}
                      className={`group border-b border-admin-border align-top last:border-0 ${
                        selected.includes(p.id) ? "bg-brand-green/[0.04]" : "hover:bg-zinc-50/60"
                      }`}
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
                        <TitleCell post={p} isTrash={isTrash} />
                        {rowActions(p, true)}
                      </td>
                      {columns.author !== false && (
                        <td className="py-3.5 pr-4">
                          {p.author ? (
                            <Link href={buildHref({ view: query.view, author: p.author.id })} className={wpLink}>
                              {p.author.name}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      {columns.categories !== false && (
                        <td className="py-3.5 pr-4">
                          <TermLinks terms={p.categories} hrefFor={(id) => buildHref({ view: query.view, cat: id })} />
                        </td>
                      )}
                      {columns.tags !== false && (
                        <td className="py-3.5 pr-4">
                          <TermLinks terms={p.tags} hrefFor={(id) => buildHref({ view: query.view, tag: id })} />
                        </td>
                      )}
                      {columns.date !== false && (
                        <td className="py-3.5 pr-4 text-[13.5px]">
                          <DateCell post={p} />
                        </td>
                      )}
                    </tr>
                  ),
                )}
              </tbody>
            </table>

            {/* Phone cards */}
            <div className="md:hidden">
              <label className="flex min-h-12 items-center gap-3 border-b border-admin-border bg-zinc-50/70 px-4 text-[13.5px] font-semibold text-zinc-600">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="size-6 accent-brand-green"
                />
                Select all
              </label>
              <ul>
                {items.map((p) => (
                  <li key={p.id} className="border-b border-admin-border last:border-0">
                    {quickEditId === p.id ? (
                      quickEdit(p, "card")
                    ) : (
                      <div
                        className={`flex gap-3 px-4 py-3.5 ${selected.includes(p.id) ? "bg-brand-green/[0.04]" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={() => toggle(p.id)}
                          aria-label={`Select “${p.title}”`}
                          className="mt-1 size-6 shrink-0 accent-brand-green"
                        />
                        <div className="min-w-0 flex-1">
                          <TitleCell post={p} isTrash={isTrash} />
                          <p className="mt-1 text-[13px] text-muted">
                            {p.author?.name ?? "—"} · <DateCell post={p} inline />
                          </p>
                          {p.categories.length > 0 && (
                            <p className="mt-0.5 text-[13px] text-muted">
                              <TermLinks
                                terms={p.categories}
                                hrefFor={(id) => buildHref({ view: query.view, cat: id })}
                              />
                            </p>
                          )}
                          {rowActions(p, false)}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      <div className="flex justify-end">
        <Pagination {...props} />
      </div>
    </div>
  );
}

function TitleCell({ post, isTrash }: { post: PostListItem; isTrash: boolean }) {
  const state =
    post.status === "draft"
      ? "Draft"
      : post.status === "pending"
        ? "Pending"
        : post.isScheduled
          ? "Scheduled"
          : post.visibility === "private"
            ? "Private"
            : null;
  const title = post.title || "(no title)";
  return (
    <div className="text-[15px] leading-snug font-semibold">
      {post.canEdit && !isTrash ? (
        <Link href={`/admin/posts/${post.id}/edit`} className="text-wp-link hover:text-wp-link-hover hover:underline">
          {title}
        </Link>
      ) : (
        <span>{title}</span>
      )}
      {state && <span className="font-semibold text-zinc-500"> — {state}</span>}
      {post.isBreaking && (
        <span className="ml-2 inline-flex translate-y-[-1px] items-center gap-0.5 rounded bg-red-600 px-1.5 py-0.5 align-middle text-[11px] font-bold tracking-wide text-white uppercase">
          <Zap className="size-3" /> Breaking
        </span>
      )}
      {post.isFeatured && (
        <span className="ml-2 inline-flex translate-y-[-1px] items-center gap-0.5 rounded bg-brand-gold/20 px-1.5 py-0.5 align-middle text-[11px] font-bold tracking-wide text-[#7a5a14] uppercase">
          <Star className="size-3" /> Featured
        </span>
      )}
    </div>
  );
}

function RowActions({
  post,
  isTrash,
  hoverOnly,
  onQuickEdit,
  onApprove,
  onTrash,
  onRestore,
  onDelete,
}: {
  post: PostListItem;
  isTrash: boolean;
  hoverOnly: boolean;
  onQuickEdit: () => void;
  onApprove?: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const link =
    "inline-flex min-h-9 items-center text-[13.5px] text-wp-link hover:text-wp-link-hover hover:underline md:min-h-7";
  const danger = "inline-flex min-h-9 items-center text-[13.5px] text-wp-error hover:underline md:min-h-7";
  const actions: React.ReactNode[] = [];
  const isLive = post.status === "publish" && !post.isScheduled;

  if (isTrash) {
    if (post.canDelete) {
      actions.push(
        <button key="r" type="button" onClick={onRestore} className={link}>
          Restore
        </button>,
        <button key="d" type="button" onClick={onDelete} className={danger}>
          Delete Permanently
        </button>,
      );
    }
  } else {
    if (onApprove && post.canEdit) {
      actions.push(
        <button
          key="a"
          type="button"
          onClick={onApprove}
          className="inline-flex min-h-9 items-center gap-1 text-[13.5px] font-semibold text-brand-green hover:underline md:min-h-7"
        >
          <Check className="size-4" aria-hidden="true" />
          Approve
        </button>,
      );
    }
    if (post.canEdit) {
      actions.push(
        <Link key="e" href={`/admin/posts/${post.id}/edit`} className={link}>
          Edit
        </Link>,
        <button key="q" type="button" onClick={onQuickEdit} className={link}>
          Quick Edit
        </button>,
      );
    }
    if (post.canDelete) {
      actions.push(
        <button key="t" type="button" onClick={onTrash} className={danger}>
          Trash
        </button>,
      );
    }
    if (isLive) {
      actions.push(
        <a key="v" href={postPath(post.slug)} target="_blank" rel="noopener" className={link}>
          View
        </a>,
        <ShareAction key="s" title={post.title} url={postUrl(post.slug)} className={link} />,
      );
    } else if (post.canEdit) {
      actions.push(
        <a key="p" href={`/admin/preview/${post.id}`} target="_blank" rel="noopener" className={link}>
          Preview
        </a>,
      );
    }
  }
  if (!actions.length) return null;

  return (
    <div
      className={`mt-1 flex flex-wrap items-center gap-x-1 ${
        hoverOnly
          ? "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
          : ""
      }`}
    >
      {actions.map((a, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && (
            <span aria-hidden="true" className="text-zinc-300">
              |
            </span>
          )}
          {a}
        </span>
      ))}
    </div>
  );
}

function DateCell({ post, inline = false }: { post: PostListItem; inline?: boolean }) {
  const [labelText, iso] =
    post.status === "publish" && post.publishedAt
      ? [post.isScheduled ? "Scheduled" : "Published", post.publishedAt]
      : ["Last Modified", post.updatedAt];
  if (inline) {
    return (
      <span>
        {labelText} {formatListDate(iso)}
      </span>
    );
  }
  return (
    <>
      <span className="block text-zinc-600">{labelText}</span>
      <span className="block">{formatListDate(iso)}</span>
    </>
  );
}

function TermLinks({ terms, hrefFor }: { terms: { id: string; name: string }[]; hrefFor: (id: string) => string }) {
  if (!terms.length) return <span>—</span>;
  return (
    <>
      {terms.map((t, i) => (
        <span key={t.id}>
          {i > 0 && ", "}
          <Link href={hrefFor(t.id)} className={wpLink}>
            {t.name}
          </Link>
        </span>
      ))}
    </>
  );
}

function Pagination({ total, totalPages, page, query }: Props) {
  return (
    <SharedPagination
      action="/admin/posts"
      params={{
        post_status: query.view === "all" ? undefined : query.view,
        s: query.s,
        cat: query.cat,
        tag: query.tag,
        m: query.m,
        author: query.author,
      }}
      total={total}
      totalPages={totalPages}
      page={page}
    />
  );
}

type BulkEditValue = NonNullable<BulkInput["edit"]>;

function BulkEdit({
  posts,
  categories,
  canPublish,
  busy,
  onRemove,
  onCancel,
  onSubmit,
}: {
  posts: PostListItem[];
  categories: CategoryOption[];
  canPublish: boolean;
  busy: boolean;
  onRemove: (id: string) => void;
  onCancel: () => void;
  onSubmit: (edit: BulkEditValue) => void;
}) {
  const [status, setStatus] = useState("");
  const [cats, setCats] = useState<string[]>([]);
  const [tags, setTags] = useState("");
  const [featured, setFeatured] = useState("");
  const [breaking, setBreaking] = useState("");
  const tri = (v: string) => (v === "" ? null : v === "yes");

  return (
    <section aria-label="Bulk Edit" className={`${card} p-4`}>
      <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Bulk Edit</p>
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <p className={label}>Selected posts ({posts.length})</p>
          <ul className="max-h-52 overflow-y-auto rounded-lg border border-admin-border bg-white">
            {posts.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 border-b border-admin-border px-3 py-1.5 text-[13.5px] last:border-0"
              >
                <span className="truncate">{p.title}</span>
                <button
                  type="button"
                  onClick={() => onRemove(p.id)}
                  className="min-h-8 shrink-0 px-1 text-wp-link hover:underline"
                  aria-label={`Remove “${p.title}” from bulk edit`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={label}>Add categories</p>
          <CategoryChecklist options={categories} selected={cats} onChange={setCats} idPrefix="bulk-cat" />
        </div>
        <div className="space-y-3">
          <div>
            <label htmlFor="bulk-tags" className={label}>
              Add tags
            </label>
            <input
              id="bulk-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Comma separated"
              className={input}
            />
          </div>
          <div>
            <label htmlFor="bulk-status" className={label}>
              Status
            </label>
            <select
              id="bulk-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`${select} w-full`}
            >
              <option value="">— No Change —</option>
              {canPublish && <option value="publish">Published</option>}
              <option value="pending">Pending Review</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="bulk-featured" className={label}>
                Featured
              </label>
              <select
                id="bulk-featured"
                value={featured}
                onChange={(e) => setFeatured(e.target.value)}
                className={`${select} w-full`}
              >
                <option value="">— No Change —</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label htmlFor="bulk-breaking" className={label}>
                Breaking
              </label>
              <select
                id="bulk-breaking"
                value={breaking}
                onChange={(e) => setBreaking(e.target.value)}
                className={`${select} w-full`}
              >
                <option value="">— No Change —</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={busy || posts.length === 0}
          onClick={() =>
            onSubmit({
              status: (status || null) as BulkEditValue["status"],
              addCategories: cats,
              addTags: tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
              featured: tri(featured),
              breaking: tri(breaking),
            })
          }
          className={btnPrimary}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </section>
  );
}

/** Screen Options for the posts list: columns + items per page. */
export function PostsScreenOptions({ perPage }: { perPage: number }) {
  const router = useRouter();
  const [columns, setColumns] = useColumns();
  const [value, setValue] = useState(String(perPage));
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-[15px] font-semibold">Columns</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {COLUMNS.map((c) => (
            <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={columns[c.id] !== false}
                onChange={(e) => setColumns({ ...columns, [c.id]: e.target.checked })}
                className="size-[18px] accent-brand-green"
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = Math.min(100, Math.max(1, Math.floor(Number(value)) || 20));
          document.cookie = `${POSTS_PER_PAGE_COOKIE}=${n}; path=/admin; max-age=31536000; samesite=lax`;
          setValue(String(n));
          router.refresh();
        }}
        className="flex flex-wrap items-end gap-2"
      >
        <div>
          <label htmlFor="per-page" className={label}>
            Number of items per page
          </label>
          <input
            id="per-page"
            type="number"
            min={1}
            max={100}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={`${input} w-28`}
          />
        </div>
        <button type="submit" className={btnPrimary}>
          Apply
        </button>
      </form>
    </div>
  );
}
