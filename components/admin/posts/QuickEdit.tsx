"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { quickEditPost } from "@/lib/posts/actions";
import { fromSiteInput, toSiteInput } from "@/lib/dates";
import type { CategoryOption, PostListItem } from "@/lib/posts/types";
import { btnPrimary, btnSecondary, input, label, select, textarea } from "@/components/admin/ui/styles";

export function CategoryChecklist({
  options,
  selected,
  onChange,
  idPrefix,
}: {
  options: CategoryOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
  idPrefix: string;
}) {
  return (
    <ul className="max-h-52 overflow-y-auto rounded-lg border border-admin-border bg-white px-1 py-1">
      {options.map((o) => (
        <li key={o.id}>
          <label
            htmlFor={`${idPrefix}-${o.id}`}
            className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[14px] hover:bg-zinc-50"
            style={{ paddingLeft: 8 + o.depth * 18 }}
          >
            <input
              id={`${idPrefix}-${o.id}`}
              type="checkbox"
              checked={selected.includes(o.id)}
              onChange={() =>
                onChange(selected.includes(o.id) ? selected.filter((s) => s !== o.id) : [...selected, o.id])
              }
              className="size-[18px] accent-brand-green"
            />
            {o.name}
          </label>
        </li>
      ))}
    </ul>
  );
}

/** Inline "Quick Edit" form for one post. */
export function QuickEdit({
  post,
  categories,
  canPublish,
  onCancel,
  onSaved,
  layout,
}: {
  post: PostListItem;
  categories: CategoryOption[];
  canPublish: boolean;
  onCancel: () => void;
  onSaved: () => void;
  /** The list renders a table (desktop) and cards (phone); ids must differ between the two copies. */
  layout: "table" | "card";
}) {
  const [title, setTitle] = useState(post.title === "(no title)" ? "" : post.title);
  const [slug, setSlug] = useState(post.slug);
  const [date, setDate] = useState(toSiteInput(post.publishedAt));
  const [status, setStatus] = useState<"draft" | "pending" | "publish">(
    post.status === "trash" ? "draft" : post.status,
  );
  const [cats, setCats] = useState(post.categories.map((c) => c.id));
  const [tags, setTags] = useState(post.tags.map((t) => t.name).join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    const res = await quickEditPost({
      id: post.id,
      title,
      slug,
      publishedAt: fromSiteInput(date),
      status,
      categories: cats,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    }).catch(() => ({ ok: false as const, error: "Could not save. Check your connection." }));
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onSaved();
  };

  const id = `qe-${layout}-${post.id}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      aria-label={`Quick edit “${post.title}”`}
      className="bg-zinc-50 p-4"
    >
      <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Quick Edit</p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div>
            <label htmlFor={`${id}-title`} className={label}>
              Title
            </label>
            <input
              id={`${id}-title`}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={input}
            />
          </div>
          <div>
            <label htmlFor={`${id}-slug`} className={label}>
              Slug
            </label>
            <input id={`${id}-slug`} value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor={`${id}-date`} className={label}>
              Date (WAT)
            </label>
            <input
              id={`${id}-date`}
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={input}
            />
          </div>
          <div>
            <label htmlFor={`${id}-status`} className={label}>
              Status
            </label>
            <select
              id={`${id}-status`}
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className={`${select} w-full`}
            >
              {(canPublish || post.status === "publish") && <option value="publish">Published</option>}
              <option value="pending">Pending Review</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        <div>
          <p className={label}>Categories</p>
          <CategoryChecklist options={categories} selected={cats} onChange={setCats} idPrefix={`${id}-cat`} />
        </div>
        <div>
          <label htmlFor={`${id}-tags`} className={label}>
            Tags
          </label>
          <textarea
            id={`${id}-tags`}
            rows={5}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className={textarea}
          />
          <p className="mt-1.5 text-[13px] text-muted">Separate tags with commas.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}
