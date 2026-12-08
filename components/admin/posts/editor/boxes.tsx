"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Search, X } from "lucide-react";
import { addCategory, searchTags } from "@/lib/posts/actions";
import { cldUrl } from "@/lib/cloudinary-url";
import type { CategoryOption, FeaturedImage, TermRef } from "@/lib/posts/types";
import { siteConfig } from "@/lib/site";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { Postbox } from "@/components/admin/ui/Postbox";
import { btnGhost, btnSecondary, helpText, input, label, select, textarea } from "@/components/admin/ui/styles";

// ───────────────────────────── Categories ─────────────────────────────

export function CategoriesBox({
  options,
  selected,
  onChange,
  canManage,
  onOptionsChange,
}: {
  options: CategoryOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
  canManage: boolean;
  onOptionsChange: (opts: CategoryOption[]) => void;
}) {
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const visible = filter ? options.filter((o) => o.name.toLowerCase().includes(filter.toLowerCase())) : options;
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  const add = async () => {
    setBusy(true);
    setError("");
    const res = await addCategory({ name, parent: parent || null });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onOptionsChange(res.categories);
    if (!selected.includes(res.category.id)) onChange([...selected, res.category.id]);
    setName("");
    setParent("");
    setAdding(false);
  };

  return (
    <Postbox title="Categories">
      {options.length > 10 && (
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Find a category…"
            aria-label="Find a category"
            className={`${input} pl-9`}
          />
        </div>
      )}
      <ul className="max-h-64 overflow-y-auto rounded-lg border border-admin-border px-1 py-1" aria-label="Categories">
        {visible.length === 0 && <li className="px-2 py-3 text-[13px] text-muted">No categories found.</li>}
        {visible.map((o) => (
          <li key={o.id}>
            <label
              className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[14px] hover:bg-zinc-50"
              style={{ paddingLeft: filter ? 8 : 8 + o.depth * 18 }}
            >
              <input
                type="checkbox"
                checked={selected.includes(o.id)}
                onChange={() => toggle(o.id)}
                className="size-[18px] shrink-0 accent-brand-green"
              />
              {o.name}
            </label>
          </li>
        ))}
      </ul>

      {canManage &&
        (adding ? (
          <div className="mt-3 space-y-2.5 rounded-lg bg-zinc-50 p-3">
            <div>
              <label htmlFor="new-cat" className={label}>
                New category name
              </label>
              <input
                id="new-cat"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (name.trim()) void add();
                  }
                }}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="new-cat-parent" className={label}>
                Parent category
              </label>
              <select
                id="new-cat-parent"
                value={parent}
                onChange={(e) => setParent(e.target.value)}
                className={`${select} w-full`}
              >
                <option value="">— None —</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {"  ".repeat(o.depth)}
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="text-[13px] text-red-700">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => void add()} disabled={!name.trim() || busy} className={btnSecondary}>
                {busy ? "Adding…" : "Add New Category"}
              </button>
              <button type="button" onClick={() => setAdding(false)} className={btnGhost}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className={`${btnGhost} mt-2 -ml-2 px-2`}>
            <Plus className="size-4" />
            Add New Category
          </button>
        ))}
    </Postbox>
  );
}

// ───────────────────────────── Tags ─────────────────────────────

export function TagsBox({
  tags,
  onChange,
  mostUsed,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  mostUsed: TermRef[];
}) {
  const [value, setValue] = useState("");
  const [suggestions, setSuggestions] = useState<TermRef[]>([]);
  const [active, setActive] = useState(-1);
  const [showMostUsed, setShowMostUsed] = useState(false);
  const reqId = useRef(0);

  const lower = useMemo(() => tags.map((t) => t.toLowerCase()), [tags]);
  const add = (raw: string) => {
    const names = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const next = [...tags];
    for (const n of names) if (!next.some((t) => t.toLowerCase() === n.toLowerCase())) next.push(n);
    onChange(next);
    setValue("");
    setSuggestions([]);
    setActive(-1);
  };

  // Suggestions as you type (debounced).
  useEffect(() => {
    const q = value.split(",").pop()?.trim() ?? "";
    if (q.length < 1) return;
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const res = await searchTags(q);
        if (id === reqId.current) {
          setSuggestions(res.filter((r) => !lower.includes(r.name.toLowerCase())));
          setActive(-1);
        }
      } catch {
        /* offline: no suggestions */
      }
    }, 200);
    return () => clearTimeout(t);
  }, [value, lower]);

  const showSuggestions = value.trim().length > 0 && suggestions.length > 0;

  return (
    <Postbox title="Tags">
      <div className="relative">
        <label htmlFor="tag-input" className="sr-only">
          Add new tag
        </label>
        <div className="flex gap-2">
          <input
            id="tag-input"
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls="tag-suggestions"
            aria-autocomplete="list"
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (!e.target.value.trim()) setSuggestions([]);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && showSuggestions) {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, suggestions.length - 1));
              } else if (e.key === "ArrowUp" && showSuggestions) {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, -1));
              } else if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                if (active >= 0 && suggestions[active]) add(suggestions[active].name);
                else if (value.trim()) add(value);
              } else if (e.key === "Escape") {
                setSuggestions([]);
              }
            }}
            placeholder="Add a tag"
            className={input}
          />
          <button type="button" onClick={() => value.trim() && add(value)} className={btnSecondary}>
            Add
          </button>
        </div>
        {showSuggestions && (
          <ul
            id="tag-suggestions"
            role="listbox"
            className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-admin-border bg-white py-1 shadow-lg"
          >
            {suggestions.map((s, i) => (
              <li
                key={s.id}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(s.name);
                }}
                className={`flex min-h-10 cursor-pointer items-center px-3 text-[14px] ${i === active ? "bg-brand-green/10" : "hover:bg-zinc-50"}`}
              >
                {s.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className={helpText}>Separate tags with commas.</p>

      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags on this post">
          {tags.map((t) => (
            <li key={t} className="inline-flex items-center rounded-full bg-zinc-100 py-0.5 pr-0.5 pl-3 text-[13.5px]">
              {t}
              <button
                type="button"
                onClick={() => onChange(tags.filter((x) => x !== t))}
                aria-label={`Remove tag ${t}`}
                className="ml-0.5 inline-flex size-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-200 hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {mostUsed.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowMostUsed((v) => !v)}
            aria-expanded={showMostUsed}
            className="min-h-10 text-[13.5px] font-medium text-wp-link hover:underline"
          >
            Choose from the most used tags
          </button>
          {showMostUsed && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {mostUsed.map((t) => {
                const on = lower.includes(t.name.toLowerCase());
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={on}
                    onClick={() => add(t.name)}
                    className="min-h-9 rounded-full border border-zinc-300 px-3 text-[13px] hover:border-brand-green hover:text-brand-green disabled:opacity-40"
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Postbox>
  );
}

// ───────────────────────────── Featured image ─────────────────────────────

export function FeaturedImageBox({
  image,
  onChange,
  canUpload,
}: {
  image: FeaturedImage | null;
  onChange: (img: FeaturedImage | null) => void;
  canUpload: boolean;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <Postbox title="Featured image">
      {image ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => canUpload && setPicking(true)}
            className="block w-full overflow-hidden rounded-lg"
            aria-label="Replace featured image"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes */}
            <img
              src={cldUrl(image.url, "w_640,c_limit,f_auto,q_auto")}
              alt={image.alt}
              className="aspect-video w-full bg-zinc-100 object-cover"
            />
          </button>
          <div>
            <label htmlFor="fi-alt" className={label}>
              Alt text
            </label>
            <input
              id="fi-alt"
              value={image.alt}
              onChange={(e) => onChange({ ...image, alt: e.target.value })}
              className={input}
            />
            <p className={helpText}>Describe the photo for people who can&apos;t see it.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canUpload && (
              <button type="button" onClick={() => setPicking(true)} className={btnSecondary}>
                Replace image
              </button>
            )}
            <button type="button" onClick={() => onChange(null)} className={`${btnGhost} text-red-700 hover:bg-red-50`}>
              Remove
            </button>
          </div>
        </div>
      ) : canUpload ? (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-zinc-300 text-[14px] font-semibold text-brand-green transition hover:border-brand-green hover:bg-brand-green/5"
        >
          <ImagePlus className="size-7" />
          Set featured image
        </button>
      ) : (
        <p className="text-[13px] text-muted">You don&apos;t have permission to upload images.</p>
      )}
      <MediaPicker
        open={picking}
        onClose={() => setPicking(false)}
        title="Featured image"
        buttonLabel="Set featured image"
        onSelect={(m) => {
          onChange({ url: m.url, publicId: m.publicId, alt: m.alt });
          setPicking(false);
        }}
      />
    </Postbox>
  );
}

// ───────────────────────────── Excerpt ─────────────────────────────

export function ExcerptBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Postbox title="Excerpt">
      <label htmlFor="excerpt" className="sr-only">
        Excerpt
      </label>
      <textarea id="excerpt" rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={textarea} />
      <p className={helpText}>
        A short summary shown on the homepage and category pages. If empty, the start of the story is used.
      </p>
    </Postbox>
  );
}

// ───────────────────────────── SEO ─────────────────────────────

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className={`text-xs tabular-nums ${length > max ? "font-semibold text-red-700" : "text-muted"}`}>
      {length}/{max}
    </span>
  );
}

export function SeoBox({
  seo,
  onChange,
  fallbackTitle,
  fallbackDescription,
  slug,
}: {
  seo: { metaTitle: string; metaDescription: string };
  onChange: (seo: { metaTitle: string; metaDescription: string }) => void;
  fallbackTitle: string;
  fallbackDescription: string;
  slug: string;
}) {
  const shownTitle = seo.metaTitle || `${fallbackTitle || "Post title"} | ${siteConfig.name}`;
  const desc = seo.metaDescription || fallbackDescription;
  const host = siteConfig.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <Postbox title="SEO">
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="seo-title" className={`${label} mb-0`}>
              Meta title
            </label>
            <Counter length={seo.metaTitle.length} max={60} />
          </div>
          <input
            id="seo-title"
            value={seo.metaTitle}
            onChange={(e) => onChange({ ...seo, metaTitle: e.target.value })}
            placeholder={fallbackTitle}
            className={input}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="seo-desc" className={`${label} mb-0`}>
              Meta description
            </label>
            <Counter length={seo.metaDescription.length} max={160} />
          </div>
          <textarea
            id="seo-desc"
            rows={3}
            value={seo.metaDescription}
            onChange={(e) => onChange({ ...seo, metaDescription: e.target.value })}
            placeholder="A one or two sentence summary for search results"
            className={textarea}
          />
        </div>
        <div>
          <p className={label}>Google preview</p>
          <div className="rounded-lg border border-admin-border bg-white p-3.5 font-[arial,sans-serif]">
            <p className="truncate text-[13px] text-[#202124]">
              {host} › {slug || "post-url"}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[18px] leading-snug text-[#1a0dab]">{shownTitle}</p>
            <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-[#4d5156]">
              {desc || "Add a meta description or excerpt to control what appears here."}
            </p>
          </div>
        </div>
      </div>
    </Postbox>
  );
}

// ───────────────────────────── Options ─────────────────────────────

function Switch({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 py-1.5">
      <span>
        <span className="block text-[14px] font-semibold">{title}</span>
        <span className="block text-[13px] text-muted">{description}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-7 w-12 rounded-full bg-zinc-300 transition peer-checked:bg-brand-green peer-focus-visible:ring-4 peer-focus-visible:ring-brand-green/25" />
        <span className="absolute top-1 left-1 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function OptionsBox({
  featured,
  breaking,
  onChange,
}: {
  featured: boolean;
  breaking: boolean;
  onChange: (v: { isFeatured?: boolean; isBreaking?: boolean }) => void;
}) {
  return (
    <Postbox title="Story options">
      <div className="divide-y divide-admin-border">
        <Switch
          checked={featured}
          onChange={(v) => onChange({ isFeatured: v })}
          title="Featured story"
          description="Can appear in the homepage Top News block."
        />
        <Switch
          checked={breaking}
          onChange={(v) => onChange({ isBreaking: v })}
          title="Breaking news"
          description="Shows in the breaking news ticker."
        />
      </div>
    </Postbox>
  );
}
