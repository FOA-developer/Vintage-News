"use client";

import { CalendarClock, Eye, Globe, Lock, Loader2, Trash2 } from "lucide-react";
import { formatLongDate, fromSiteInput, toSiteInput } from "@/lib/dates";
import type { PostStatus, PostVisibility } from "@/lib/posts/types";
import { Postbox } from "@/components/admin/ui/Postbox";
import { btnPrimary, btnSecondary, label, select } from "@/components/admin/ui/styles";

export type PublishLabels = { primary: string; save: string | null };

/** Button labels, following WordPress. */
export function publishLabels(opts: {
  savedStatus: PostStatus | null;
  status: "draft" | "pending" | "publish";
  publishedAt: string | null;
  canPublish: boolean;
  now: number;
}): PublishLabels {
  const future = !!opts.publishedAt && Date.parse(opts.publishedAt) > opts.now;
  if (!opts.canPublish) {
    return opts.savedStatus === "pending"
      ? { primary: "Update", save: null }
      : { primary: "Submit for Review", save: "Save Draft" };
  }
  if (opts.savedStatus === "publish") return { primary: "Update", save: null };
  return {
    primary: future ? "Schedule" : opts.savedStatus === "pending" ? "Approve & Publish" : "Publish",
    save: opts.status === "pending" ? "Save as Pending" : "Save Draft",
  };
}

type Props = {
  now: number;
  status: "draft" | "pending" | "publish";
  savedStatus: PostStatus | null;
  visibility: PostVisibility;
  publishedAt: string | null;
  canPublish: boolean;
  canDelete: boolean;
  isNew: boolean;
  saving: string | null;
  labels: PublishLabels;
  statusLine: React.ReactNode;
  onChange: (patch: {
    status?: "draft" | "pending" | "publish";
    visibility?: PostVisibility;
    publishedAt?: string | null;
  }) => void;
  onSave: () => void;
  onPrimary: () => void;
  onPreview: () => void;
  onTrash: () => void;
};

export function PublishBox(p: Props) {
  const published = p.savedStatus === "publish";
  const future = !!p.publishedAt && Date.parse(p.publishedAt) > p.now;
  const whenText = p.publishedAt
    ? `${published && !future ? "Published on" : "Schedule for"}: ${formatLongDate(p.publishedAt)}`
    : "Publish immediately";

  return (
    <Postbox title="Publish">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {p.labels.save && (
            <button type="button" onClick={p.onSave} disabled={!!p.saving} className={`${btnSecondary} flex-1`}>
              {p.saving === "save" && <Loader2 className="size-4 animate-spin" />}
              {p.labels.save}
            </button>
          )}
          <button type="button" onClick={p.onPreview} disabled={!!p.saving} className={`${btnSecondary} flex-1`}>
            <Eye className="size-4" />
            Preview
          </button>
        </div>

        <div>
          <label htmlFor="pub-status" className={label}>
            Status
          </label>
          <select
            id="pub-status"
            value={p.status}
            onChange={(e) => p.onChange({ status: e.target.value as Props["status"] })}
            className={`${select} w-full`}
          >
            {published && <option value="publish">Published</option>}
            <option value="pending">Pending Review</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div>
          <label htmlFor="pub-visibility" className={label}>
            <span className="inline-flex items-center gap-1.5">
              {p.visibility === "private" ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
              Visibility
            </span>
          </label>
          <select
            id="pub-visibility"
            value={p.visibility}
            onChange={(e) => p.onChange({ visibility: e.target.value as PostVisibility })}
            className={`${select} w-full`}
          >
            <option value="public">Public</option>
            <option value="private">Private (only logged-in editors)</option>
          </select>
        </div>

        <div>
          <label htmlFor="pub-date" className={label}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="size-3.5" />
              {whenText}
            </span>
          </label>
          <div className="flex gap-2">
            <input
              id="pub-date"
              type="datetime-local"
              value={toSiteInput(p.publishedAt)}
              onChange={(e) => p.onChange({ publishedAt: fromSiteInput(e.target.value) })}
              className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:h-10 sm:text-sm"
            />
            {p.publishedAt && !published && (
              <button type="button" onClick={() => p.onChange({ publishedAt: null })} className={btnSecondary}>
                Now
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[12.5px] text-muted">Nigerian time (WAT). Pick a future time to schedule.</p>
        </div>

        <div className="text-[13px] text-muted" aria-live="polite">
          {p.statusLine}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-admin-border pt-4">
          {!p.isNew && p.canDelete ? (
            <button
              type="button"
              onClick={p.onTrash}
              disabled={!!p.saving}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-[13.5px] font-medium text-red-700 hover:underline"
            >
              <Trash2 className="size-4" />
              Move to Trash
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={p.onPrimary} disabled={!!p.saving} className={btnPrimary}>
            {p.saving === "publish" && <Loader2 className="size-4 animate-spin" />}
            {p.labels.primary}
          </button>
        </div>
      </div>
    </Postbox>
  );
}
