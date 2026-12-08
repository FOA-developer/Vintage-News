"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CheckSquare, Copy, ExternalLink, ImagePlus, Loader2, Search, Trash2, X } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary-url";
import { formatDate } from "@/lib/dates";
import { deleteMedia, getMediaUsage, listLibrary, updateMediaAlt } from "@/lib/media/actions";
import type { LibraryItem, MediaUsage } from "@/lib/media/types";
import type { MediaItem } from "@/lib/posts/types";
import { Modal } from "@/components/admin/ui/Modal";
import { Notice } from "@/components/admin/ui/Notice";
import { btnPrimary, btnSecondary, helpText, input, label, select, wpLink } from "@/components/admin/ui/styles";
import { Uploader } from "./Uploader";

type Props = {
  initial: { items: LibraryItem[]; hasMore: boolean; total: number };
  me: { id: string; name: string };
  canEditOthers: boolean;
  openId?: string;
};

type NoticeState = { type: "success" | "error"; text: string } | null;

const fileName = (publicId: string) => publicId.split("/").pop() ?? publicId;

export function MediaLibrary({ initial, me, canEditOthers, openId }: Props) {
  const [items, setItems] = useState(initial.items);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [total, setTotal] = useState(initial.total);
  const [page, setPage] = useState(1);
  const [s, setS] = useState("");
  const [mine, setMine] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showUpload, setShowUpload] = useState(initial.total === 0);
  const [bulk, setBulk] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [openItem, setOpenItem] = useState<LibraryItem | null>(
    () => (openId && initial.items.find((i) => i.id === openId)) || null,
  );
  const first = useRef(true);

  const load = useCallback(async (opts: { page: number; s: string; mine: boolean }, append: boolean) => {
    setLoading(true);
    try {
      const res = await listLibrary(opts);
      setItems((prev) =>
        append ? [...prev, ...res.items.filter((i) => !prev.some((p) => p.id === i.id))] : res.items,
      );
      setHasMore(res.hasMore);
      setTotal(res.total);
      setPage(opts.page);
    } catch {
      setNotice({ type: "error", text: "Could not load the media library. Check your connection." });
    } finally {
      setLoading(false);
    }
  }, []);

  // Search (debounced) and the "mine" filter reload from page 1.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => void load({ page: 1, s, mine }, false), 300);
    return () => clearTimeout(t);
  }, [s, mine, load]);

  const onUploaded = (m: MediaItem) => {
    const item: LibraryItem = {
      ...m,
      createdAt: new Date().toISOString(),
      uploadedBy: { id: me.id, name: me.name },
      canEdit: true,
    };
    setItems((prev) => [item, ...prev.filter((p) => p.id !== item.id)]);
    setTotal((n) => n + 1);
  };

  const removeFromGrid = (ids: string[]) => {
    setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
    setTotal((n) => Math.max(0, n - ids.length));
    setSelected((sel) => sel.filter((id) => !ids.includes(id)));
  };

  const bulkDelete = async () => {
    setBusy(true);
    const res = await deleteMedia(selected);
    setBusy(false);
    setConfirmBulk(false);
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    removeFromGrid(res.deleted);
    setNotice({
      type: res.failed ? "error" : "success",
      text: `${res.deleted.length} image${res.deleted.length === 1 ? "" : "s"} permanently deleted.${res.failed ? ` ${res.failed} could not be deleted; try again.` : ""}`,
    });
    setBulk(false);
  };

  const editableSelected = items.filter((i) => selected.includes(i.id) && i.canEdit).map((i) => i.id);

  return (
    <div className="space-y-4">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {showUpload ? (
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowUpload(false)}
            aria-label="Close uploader"
            className="absolute top-2 right-2 z-10 inline-flex size-10 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          >
            <X className="size-5" />
          </button>
          <Uploader onUploaded={onUploaded} />
        </div>
      ) : (
        <button type="button" onClick={() => setShowUpload(true)} className={btnPrimary}>
          <ImagePlus className="size-4" />
          Add Media File
        </button>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-admin-border bg-white p-3 sm:flex-row sm:items-center">
        {bulk ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmBulk(true)}
              disabled={!editableSelected.length}
              className={`${btnPrimary} bg-wp-error hover:bg-red-700`}
            >
              <Trash2 className="size-4" />
              Delete permanently{editableSelected.length ? ` (${editableSelected.length})` : ""}
            </button>
            <button
              type="button"
              onClick={() => {
                setBulk(false);
                setSelected([]);
              }}
              className={btnSecondary}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {canEditOthers && (
              <>
                <label htmlFor="media-owner" className="sr-only">
                  Show
                </label>
                <select
                  id="media-owner"
                  value={mine ? "mine" : "all"}
                  onChange={(e) => setMine(e.target.value === "mine")}
                  className={select}
                >
                  <option value="all">All media items</option>
                  <option value="mine">Mine</option>
                </select>
              </>
            )}
            <button type="button" onClick={() => setBulk(true)} disabled={!items.length} className={btnSecondary}>
              <CheckSquare className="size-4" />
              Bulk select
            </button>
          </div>
        )}
        <div className="relative sm:ml-auto sm:w-72">
          <label htmlFor="media-search" className="sr-only">
            Search media
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            id="media-search"
            type="search"
            value={s}
            onChange={(e) => setS(e.target.value)}
            placeholder="Search media…"
            className={`${input} pl-9`}
          />
        </div>
      </div>
      {bulk && <p className="text-[14px] text-muted">Tap images to select them.</p>}

      <p className="text-[13.5px] text-muted" aria-live="polite">
        Showing {items.length} of {total} image{total === 1 ? "" : "s"}
        {s && ` matching “${s}”`}
      </p>

      {/* Grid */}
      {items.length === 0 && !loading ? (
        <p className="rounded-xl border border-admin-border bg-white px-4 py-12 text-center text-[15px] text-muted">
          {s || mine ? "No images found." : "No images yet. Tap Add Media File to upload your first one."}
        </p>
      ) : (
        <ul
          className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6 xl:grid-cols-8"
          aria-busy={loading}
        >
          {items.map((item) => {
            const isSel = selected.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!bulk) return setOpenItem(item);
                    if (!item.canEdit) return;
                    setSelected((sel) => (isSel ? sel.filter((x) => x !== item.id) : [...sel, item.id]));
                  }}
                  aria-pressed={bulk ? isSel : undefined}
                  aria-label={
                    bulk
                      ? `Select ${item.alt || fileName(item.publicId)}`
                      : `Details for ${item.alt || fileName(item.publicId)}`
                  }
                  className={`relative block aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 outline-none focus-visible:ring-4 focus-visible:ring-brand-green/40 ${
                    isSel ? "ring-4 ring-brand-green" : ""
                  } ${bulk && !item.canEdit ? "opacity-40" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail */}
                  <img
                    src={cldUrl(item.url, "w_300,h_300,c_fill,f_auto,q_auto")}
                    alt={item.alt}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                  {isSel && (
                    <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-md bg-brand-green text-white">
                      <Check className="size-4" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => load({ page: page + 1, s, mine }, true)}
            disabled={loading}
            className={btnSecondary}
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            Load more
          </button>
        </div>
      )}

      {openItem && (
        <DetailsDialog
          key={openItem.id}
          item={openItem}
          onClose={() => setOpenItem(null)}
          onSaved={(alt) => {
            setItems((prev) => prev.map((i) => (i.id === openItem.id ? { ...i, alt } : i)));
            setOpenItem((o) => (o ? { ...o, alt } : o));
          }}
          onDeleted={() => {
            removeFromGrid([openItem.id]);
            setOpenItem(null);
            setNotice({ type: "success", text: "Image permanently deleted." });
          }}
        />
      )}

      <Modal
        open={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        title="Delete images permanently?"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setConfirmBulk(false)} className={btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={bulkDelete}
              disabled={busy}
              className={`${btnPrimary} bg-wp-error hover:bg-red-700`}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Delete {editableSelected.length}
            </button>
          </>
        }
      >
        <p className="text-[14.5px]">
          You are about to permanently delete {editableSelected.length} image{editableSelected.length === 1 ? "" : "s"}.
          Posts using {editableSelected.length === 1 ? "it" : "them"} as a featured image will show a placeholder
          instead. This can’t be undone.
        </p>
      </Modal>
    </div>
  );
}

/** "Attachment details": preview, file info, alt text, link, where it's used, delete. */
function DetailsDialog({
  item,
  onClose,
  onSaved,
  onDeleted,
}: {
  item: LibraryItem;
  onClose: () => void;
  onSaved: (alt: string) => void;
  onDeleted: () => void;
}) {
  const [alt, setAlt] = useState(item.alt);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<MediaUsage | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMediaUsage(item.id)
      .then((u) => !cancelled && setUsage(u))
      .catch(() => !cancelled && setUsage({ posts: [], total: 0 }));
    return () => {
      cancelled = true;
    };
  }, [item.id]);

  const save = async () => {
    setSaving(true);
    setError("");
    const res = await updateMediaAlt({ id: item.id, alt });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setSaved(true);
    onSaved(alt.trim());
    setTimeout(() => setSaved(false), 2000);
  };

  const remove = async () => {
    setDeleting(true);
    const res = await deleteMedia([item.id]);
    setDeleting(false);
    if (!res.ok) {
      setConfirm(false);
      return setError(res.error);
    }
    onDeleted();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the URL is visible to copy by hand */
    }
  };

  return (
    <Modal open onClose={onClose} title="Attachment details" size="xl">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex items-center justify-center rounded-lg bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#fff_0%_50%)] bg-[length:20px_20px] p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary preview */}
          <img
            src={cldUrl(item.url, "w_1200,c_limit,f_auto,q_auto")}
            alt={item.alt}
            className="max-h-[50dvh] w-auto max-w-full rounded object-contain md:max-h-[65dvh]"
          />
        </div>
        <div className="min-w-0 space-y-4 text-[14px]">
          {error && <Notice type="error">{error}</Notice>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13.5px]">
            <dt className="font-semibold">File name:</dt>
            <dd className="break-all text-zinc-700">{fileName(item.publicId)}</dd>
            <dt className="font-semibold">Uploaded on:</dt>
            <dd className="text-zinc-700">{formatDate(item.createdAt)}</dd>
            <dt className="font-semibold">Uploaded by:</dt>
            <dd className="text-zinc-700">{item.uploadedBy?.name ?? "—"}</dd>
            {item.width && item.height && (
              <>
                <dt className="font-semibold">Dimensions:</dt>
                <dd className="text-zinc-700">
                  {item.width} by {item.height} pixels
                </dd>
              </>
            )}
          </dl>

          <div>
            <label htmlFor="media-alt" className={label}>
              Alternative text
            </label>
            <textarea
              id="media-alt"
              rows={2}
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              disabled={!item.canEdit}
              className="block w-full rounded-lg border border-zinc-300 px-3 py-2 text-base outline-none focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:text-sm"
            />
            <p className={helpText}>
              Describe the photo for people who can’t see it. Also used as the caption on articles.
            </p>
            {item.canEdit && (
              <button
                type="button"
                onClick={save}
                disabled={saving || alt === item.alt}
                className={`${btnPrimary} mt-2`}
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : null}
                {saved ? "Saved" : "Save alt text"}
              </button>
            )}
          </div>

          <div>
            <label htmlFor="media-url" className={label}>
              File URL
            </label>
            <div className="flex gap-2">
              <input
                id="media-url"
                readOnly
                value={item.url}
                onFocus={(e) => e.target.select()}
                className={`${input} min-w-0 flex-1 text-[13px]`}
              />
              <button type="button" onClick={copy} className={btnSecondary} aria-label="Copy URL to clipboard">
                {copied ? <Check className="size-4 text-brand-green" /> : <Copy className="size-4" />}
                <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <a
              href={item.url}
              target="_blank"
              rel="noopener"
              className={`${wpLink} mt-2 inline-flex min-h-9 items-center gap-1 text-[13.5px]`}
            >
              View full size <ExternalLink className="size-3.5" />
            </a>
          </div>

          <div>
            <p className={label}>Used in</p>
            {!usage ? (
              <p className="flex items-center gap-2 text-muted">
                <Loader2 className="size-4 animate-spin" /> Checking…
              </p>
            ) : usage.total === 0 ? (
              <p className="text-muted">Not used in any post.</p>
            ) : (
              <ul className="space-y-1">
                {usage.posts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/posts/${p.id}/edit`} className={wpLink}>
                      {p.title}
                    </Link>
                  </li>
                ))}
                {usage.total > usage.posts.length && (
                  <li className="text-muted">…and {usage.total - usage.posts.length} more</li>
                )}
              </ul>
            )}
          </div>

          {item.canEdit && (
            <div className="border-t border-admin-border pt-4">
              {confirm ? (
                <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="text-[13.5px] text-red-900">
                    {usage && usage.total > 0
                      ? `This image is used in ${usage.total} post${usage.total === 1 ? "" : "s"}. They will show a placeholder instead. `
                      : ""}
                    Delete it permanently? This can’t be undone.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={remove}
                      disabled={deleting}
                      className={`${btnPrimary} bg-wp-error hover:bg-red-700`}
                    >
                      {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                      Yes, delete
                    </button>
                    <button type="button" onClick={() => setConfirm(false)} className={btnSecondary}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirm(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 text-[14px] font-medium text-wp-error hover:underline"
                >
                  <Trash2 className="size-4" />
                  Delete permanently
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
