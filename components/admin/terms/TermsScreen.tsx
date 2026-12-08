"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Search } from "lucide-react";
import { deleteTerms, saveTerm } from "@/lib/terms/actions";
import {
  TERM_LABELS,
  termPath,
  termsPerPageCookie,
  type TermKind,
  type TermOrderBy,
  type TermRow,
} from "@/lib/terms/types";
import type { CategoryOption } from "@/lib/posts/types";
import { useScreenOption } from "@/lib/admin/use-screen-option";
import { Notice } from "@/components/admin/ui/Notice";
import { Pagination } from "@/components/admin/ui/Pagination";
import { Postbox } from "@/components/admin/ui/Postbox";
import {
  btnPrimary,
  btnSecondary,
  card,
  helpText,
  input,
  label,
  select,
  textarea,
  wpLink,
} from "@/components/admin/ui/styles";

type Query = { s?: string; orderby?: TermOrderBy; order?: "asc" | "desc" };

type Props = {
  kind: TermKind;
  items: TermRow[];
  total: number;
  totalPages: number;
  page: number;
  query: Query;
  parents: CategoryOption[];
};

const COLUMNS = [
  { id: "description", label: "Description" },
  { id: "slug", label: "Slug" },
  { id: "count", label: "Count" },
] as const;
type ColumnId = (typeof COLUMNS)[number]["id"];
const useColumns = (kind: TermKind) =>
  useScreenOption<Record<ColumnId, boolean>>(`${kind}.columns`, { description: true, slug: true, count: true });

const postsHref = (kind: TermKind, id: string) => `/admin/posts?${kind === "category" ? "cat" : "tag"}=${id}`;

type NoticeState = { type: "success" | "error"; text: string } | null;

export function TermsScreen(props: Props) {
  const { kind, items, query } = props;
  const L = TERM_LABELS[kind];
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [columns] = useColumns(kind);
  const refresh = () => startTransition(() => router.refresh());
  const plural = (n: number) => `${n} ${n === 1 ? L.one : L.many}`;

  const remove = async (ids: string[], names: string[]) => {
    const what = ids.length === 1 ? `the ${L.one} “${names[0]}”` : plural(ids.length);
    if (!window.confirm(`Delete ${what} permanently? Posts are kept; they just lose this ${L.one}.`)) return;
    setBusy(true);
    const res = await deleteTerms({ kind, ids }).catch(() => ({
      ok: false as const,
      error: "Something went wrong. Check your connection.",
    }));
    setBusy(false);
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setNotice({ type: "success", text: `${plural(res.done)} deleted.` });
    setSelected([]);
    refresh();
  };

  const allSelected = items.length > 0 && items.every((i) => selected.includes(i.id));
  const toggleAll = () => setSelected(allSelected ? [] : items.map((i) => i.id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const nameCell = (t: TermRow) => (
    <div className="text-[15px] leading-snug font-semibold">
      {t.depth > 0 && (
        <span className="text-zinc-400" aria-hidden="true">
          {"— ".repeat(t.depth)}
        </span>
      )}
      <Link
        href={`${L.base}/${t.id}`}
        className="inline-block py-1 text-wp-link hover:text-wp-link-hover hover:underline"
      >
        {t.name}
      </Link>
    </div>
  );
  const actions = (t: TermRow, hoverOnly: boolean) => (
    <RowActions
      hoverOnly={hoverOnly}
      editHref={`${L.base}/${t.id}`}
      viewHref={termPath(kind, t.slug)}
      onQuickEdit={() => setQuickEditId(t.id)}
      onDelete={() => void remove([t.id], [t.name])}
    />
  );
  const quickEdit = (t: TermRow, layout: "table" | "card") => (
    <QuickEdit
      layout={layout}
      kind={kind}
      term={t}
      onCancel={() => setQuickEditId(null)}
      onSaved={() => {
        setQuickEditId(null);
        setNotice({ type: "success", text: `${L.cap} updated.` });
        refresh();
      }}
    />
  );
  const countLink = (t: TermRow) => (
    <Link
      href={postsHref(kind, t.id)}
      className={`${wpLink} underline tabular-nums`}
      aria-label={`${t.count} posts in ${t.name}`}
    >
      {t.count}
    </Link>
  );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      {/* Add new */}
      <AddTermForm
        kind={kind}
        parents={props.parents}
        onAdded={(name) => {
          setNotice({ type: "success", text: `${L.cap} “${name}” added.` });
          refresh();
        }}
      />

      {/* List */}
      <div className="min-w-0 space-y-4">
        {notice && (
          <Notice type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.text}
          </Notice>
        )}

        <Form action={L.base} role="search" className="flex gap-2 sm:max-w-md">
          <label htmlFor="term-search-input" className="sr-only">
            Search {L.many}
          </label>
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="term-search-input"
              type="search"
              name="s"
              defaultValue={query.s}
              placeholder={`Search ${L.many}`}
              className={`${input} pl-9`}
            />
          </div>
          <button type="submit" className={btnSecondary}>
            Search
          </button>
        </Form>
        {query.s && (
          <p className="text-[14px] text-muted">
            Search results for: <strong className="text-ink">“{query.s}”</strong>{" "}
            <Link href={L.base} className={wpLink}>
              Clear search
            </Link>
          </p>
        )}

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
              <option value="delete">Delete</option>
            </select>
            <button
              type="button"
              disabled={!bulkAction || busy}
              onClick={() => {
                if (!selected.length) return setNotice({ type: "error", text: `Select one or more ${L.many} first.` });
                void remove(
                  selected,
                  items.filter((i) => selected.includes(i.id)).map((i) => i.name),
                );
              }}
              className={btnSecondary}
            >
              Apply
            </button>
          </div>
          <Pagination
            action={L.base}
            params={query}
            total={props.total}
            totalPages={props.totalPages}
            page={props.page}
          />
        </div>

        <div className={`${card} relative overflow-hidden`} aria-busy={refreshing || busy}>
          {(refreshing || busy) && (
            <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-brand-green" aria-hidden="true" />
          )}
          {items.length === 0 ? (
            <p className="px-4 py-12 text-center text-[15px] text-muted">
              {query.s ? `No ${L.many} found.` : `No ${L.many} yet. Add your first one with the form.`}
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
                    <SortHeader query={query} base={L.base} k="name" className="py-3 pr-4">
                      Name
                    </SortHeader>
                    {columns.description !== false && (
                      <th scope="col" className="py-3 pr-4 font-semibold">
                        Description
                      </th>
                    )}
                    {columns.slug !== false && (
                      <SortHeader query={query} base={L.base} k="slug" className="w-44 py-3 pr-4">
                        Slug
                      </SortHeader>
                    )}
                    {columns.count !== false && (
                      <SortHeader query={query} base={L.base} k="count" className="w-20 py-3 pr-4">
                        Count
                      </SortHeader>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((t) =>
                    quickEditId === t.id ? (
                      <tr key={t.id} className="border-b border-admin-border">
                        <td colSpan={5} className="p-0">
                          {quickEdit(t, "table")}
                        </td>
                      </tr>
                    ) : (
                      <tr
                        key={t.id}
                        className={`group border-b border-admin-border align-top last:border-0 ${selected.includes(t.id) ? "bg-brand-green/[0.04]" : "hover:bg-zinc-50/60"}`}
                      >
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selected.includes(t.id)}
                            onChange={() => toggle(t.id)}
                            aria-label={`Select “${t.name}”`}
                            className="size-[18px] accent-brand-green"
                          />
                        </td>
                        <td className="py-3.5 pr-4">
                          {nameCell(t)}
                          {actions(t, true)}
                        </td>
                        {columns.description !== false && (
                          <td className="py-3.5 pr-4 text-zinc-700">
                            {t.description ? (
                              <span className="line-clamp-2">{t.description}</span>
                            ) : (
                              <span className="text-zinc-400">—</span>
                            )}
                          </td>
                        )}
                        {columns.slug !== false && <td className="py-3.5 pr-4 break-all text-zinc-700">{t.slug}</td>}
                        {columns.count !== false && <td className="py-3.5 pr-4">{countLink(t)}</td>}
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
                  {items.map((t) => (
                    <li key={t.id} className="border-b border-admin-border last:border-0">
                      {quickEditId === t.id ? (
                        quickEdit(t, "card")
                      ) : (
                        <div
                          className={`flex gap-3 px-4 py-3.5 ${selected.includes(t.id) ? "bg-brand-green/[0.04]" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(t.id)}
                            onChange={() => toggle(t.id)}
                            aria-label={`Select “${t.name}”`}
                            className="mt-1 size-6 shrink-0 accent-brand-green"
                          />
                          <div className="min-w-0 flex-1">
                            {nameCell(t)}
                            <p className="mt-1 text-[13px] break-all text-muted">
                              /{t.slug} · {countLink(t)} post{t.count === 1 ? "" : "s"}
                            </p>
                            {t.description && (
                              <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{t.description}</p>
                            )}
                            {actions(t, false)}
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
          <Pagination
            action={L.base}
            params={query}
            total={props.total}
            totalPages={props.totalPages}
            page={props.page}
          />
        </div>

        {kind === "category" ? (
          <p className={helpText}>
            Deleting a category does not delete its posts; they simply lose that category. Its sub-categories move up a
            level.
          </p>
        ) : (
          <p className={helpText}>
            Tags can be turned into categories later if needed. Deleting a tag does not delete its posts.
          </p>
        )}
      </div>
    </div>
  );
}

function SortHeader({
  query,
  base,
  k,
  children,
  className,
}: {
  query: Query;
  base: string;
  k: TermOrderBy;
  children: React.ReactNode;
  className: string;
}) {
  const active = query.orderby === k;
  const p = new URLSearchParams();
  if (query.s) p.set("s", query.s);
  p.set("orderby", k);
  p.set("order", active && query.order !== "desc" ? "desc" : "asc");
  return (
    <th
      scope="col"
      className={className}
      aria-sort={active ? (query.order === "desc" ? "descending" : "ascending") : undefined}
    >
      <Link href={`${base}?${p}`} className="inline-flex items-center gap-1 font-semibold hover:text-ink">
        {children}
        {active && (query.order === "desc" ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />)}
      </Link>
    </th>
  );
}

function RowActions({
  hoverOnly,
  editHref,
  viewHref,
  onQuickEdit,
  onDelete,
}: {
  hoverOnly: boolean;
  editHref: string;
  viewHref: string;
  onQuickEdit: () => void;
  onDelete: () => void;
}) {
  const link =
    "inline-flex min-h-9 items-center text-[13.5px] text-wp-link hover:text-wp-link-hover hover:underline md:min-h-7";
  const sep = (
    <span aria-hidden="true" className="text-zinc-300">
      |
    </span>
  );
  return (
    <div
      className={`mt-1 flex flex-wrap items-center gap-x-1 ${
        hoverOnly
          ? "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
          : ""
      }`}
    >
      <Link href={editHref} className={link}>
        Edit
      </Link>
      {sep}
      <button type="button" onClick={onQuickEdit} className={link}>
        Quick Edit
      </button>
      {sep}
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex min-h-9 items-center text-[13.5px] text-wp-error hover:underline md:min-h-7"
      >
        Delete
      </button>
      {sep}
      <a href={viewHref} target="_blank" rel="noopener" className={link}>
        View
      </a>
    </div>
  );
}

function QuickEdit({
  kind,
  term,
  onCancel,
  onSaved,
  layout,
}: {
  kind: TermKind;
  term: TermRow;
  onCancel: () => void;
  onSaved: () => void;
  /** Rendered in both the table (desktop) and cards (phone); ids must differ between the two. */
  layout: "table" | "card";
}) {
  const [name, setName] = useState(term.name);
  const [slug, setSlug] = useState(term.slug);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = `qe-${layout}-${term.id}`;
  return (
    <form
      aria-label={`Quick edit “${term.name}”`}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const res = await saveTerm({
          kind,
          id: term.id,
          name,
          slug,
          parent: term.parent,
          description: term.description,
        }).catch(() => ({
          ok: false as const,
          error: "Could not save. Check your connection.",
        }));
        setBusy(false);
        if (!res.ok) return setError(res.error);
        onSaved();
      }}
      className="bg-zinc-50 p-4"
    >
      <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Quick Edit</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            Name
          </label>
          <input id={`${id}-name`} autoFocus value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor={`${id}-slug`} className={label}>
            Slug
          </label>
          <input id={`${id}-slug`} value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update {TERM_LABELS[kind].cap}
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function AddTermForm({
  kind,
  parents,
  onAdded,
}: {
  kind: TermKind;
  parents: CategoryOption[];
  onAdded: (name: string) => void;
}) {
  const L = TERM_LABELS[kind];
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parent, setParent] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <Postbox title={`Add New ${L.cap}`}>
      <form
        aria-label={`Add New ${L.cap}`}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const res = await saveTerm({ kind, name, slug, parent: parent || null, description }).catch(() => ({
            ok: false as const,
            error: "Could not save. Check your connection.",
          }));
          setBusy(false);
          if (!res.ok) return setError(res.error);
          setName("");
          setSlug("");
          setDescription("");
          onAdded(res.name);
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="tag-name" className={label}>
            Name
          </label>
          <input id="tag-name" required value={name} onChange={(e) => setName(e.target.value)} className={input} />
          <p className={helpText}>The name is how it appears on your site.</p>
        </div>
        <div>
          <label htmlFor="tag-slug" className={label}>
            Slug
          </label>
          <input id="tag-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
          <p className={helpText}>
            The web-address version of the name: lowercase letters, numbers and hyphens. Leave empty to create it from
            the name.
          </p>
        </div>
        {kind === "category" && (
          <div>
            <label htmlFor="parent" className={label}>
              Parent Category
            </label>
            <select
              id="parent"
              value={parent}
              onChange={(e) => setParent(e.target.value)}
              className={`${select} w-full`}
            >
              <option value="">None</option>
              {parents.map((o) => (
                <option key={o.id} value={o.id}>
                  {"   ".repeat(o.depth)}
                  {o.name}
                </option>
              ))}
            </select>
            <p className={helpText}>Optional. For example, “Football” could sit under “Sports”.</p>
          </div>
        )}
        <div>
          <label htmlFor="tag-description" className={label}>
            Description
          </label>
          <textarea
            id="tag-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={textarea}
          />
          <p className={helpText}>Optional. Some page layouts show it on the {L.one} page.</p>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || !name.trim()} className={`${btnPrimary} w-full sm:w-auto`}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Add New {L.cap}
        </button>
      </form>
    </Postbox>
  );
}

/** Screen Options for the Categories / Tags screens: columns + items per page. */
export function TermsScreenOptions({ kind, perPage }: { kind: TermKind; perPage: number }) {
  const router = useRouter();
  const [columns, setColumns] = useColumns(kind);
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
          document.cookie = `${termsPerPageCookie(kind)}=${n}; path=/admin; max-age=31536000; samesite=lax`;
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
