"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { btnSecondary, select } from "@/components/admin/ui/styles";

type Option = { slug: string; name: string };

/** An ordered list of categories: add from a list, move up/down, remove. Big touch targets for phones. */
export function OrderedPicker({
  value,
  onChange,
  options,
  addLabel,
  emptyText,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  options: Option[];
  addLabel: string;
  emptyText: string;
}) {
  const id = useId();
  const [adding, setAdding] = useState("");
  const name = (slug: string) => options.find((o) => o.slug === slug)?.name;
  const shown = value.filter((s) => name(s)); // categories deleted since are skipped
  const available = options.filter((o) => !value.includes(o.slug));

  const move = (i: number, dir: -1 | 1) => {
    const next = [...shown];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-5 text-center text-[14px] text-muted">
          {emptyText}
        </p>
      ) : (
        <ol className="divide-y divide-admin-border overflow-hidden rounded-lg border border-admin-border">
          {shown.map((slug, i) => (
            <li key={slug} className="flex items-center gap-2 bg-white py-1 pr-1 pl-3">
              <span className="w-6 shrink-0 text-[13px] font-semibold text-muted">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">{name(slug)}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={`Move ${name(slug)} up`}
                className="inline-flex size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === shown.length - 1}
                aria-label={`Move ${name(slug)} down`}
                className="inline-flex size-10 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(shown.filter((s) => s !== slug))}
                aria-label={`Remove ${name(slug)}`}
                className="inline-flex size-10 items-center justify-center rounded-md text-wp-error hover:bg-red-50"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
      {available.length > 0 && (
        <div className="flex gap-2">
          <label htmlFor={id} className="sr-only">
            {addLabel}
          </label>
          <select
            id={id}
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            className={`${select} min-w-0 flex-1 sm:max-w-72`}
          >
            <option value="">{addLabel}…</option>
            {available.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!adding}
            onClick={() => {
              onChange([...shown, adding]);
              setAdding("");
            }}
            className={btnSecondary}
          >
            <Plus className="size-4" />
            Add
          </button>
        </div>
      )}
    </div>
  );
}
