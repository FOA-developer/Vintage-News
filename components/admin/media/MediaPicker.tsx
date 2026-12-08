"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ImagePlus, Loader2 } from "lucide-react";
import { listMedia } from "@/lib/media/actions";
import { cldUrl } from "@/lib/cloudinary-url";
import type { MediaItem } from "@/lib/posts/types";
import { Modal } from "@/components/admin/ui/Modal";
import { btnPrimary, btnSecondary, helpText, input, label } from "@/components/admin/ui/styles";
import { uploadImage } from "./upload";

type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (media: MediaItem) => void;
  title: string;
  buttonLabel: string;
};

/** "Upload files" / "Media Library" dialog (like WordPress's media modal). State resets each time it opens. */
export function MediaPicker(props: Props) {
  return props.open ? <PickerDialog {...props} /> : null;
}

function PickerDialog({ open, onClose, onSelect, title, buttonLabel }: Props) {
  const [tab, setTab] = useState<"upload" | "library">("library");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const loadMore = useCallback(async () => {
    setLoading(true);
    try {
      const next = page + 1;
      const res = await listMedia(next);
      setItems((prev) => [...prev, ...res.items.filter((i) => !prev.some((p) => p.id === i.id))]);
      setHasMore(res.hasMore);
      setPage(next);
    } catch {
      setError("Could not load the media library. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  // First page of the library.
  useEffect(() => {
    let cancelled = false;
    listMedia(1)
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setHasMore(res.hasMore);
        // Nothing to choose from yet: go straight to uploading.
        if (res.items.length === 0) setTab("upload");
      })
      .catch(() => !cancelled && setError("Could not load the media library. Check your connection."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const choose = (m: MediaItem) => {
    setSelected(m);
    setAlt(m.alt);
  };

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const media = await uploadImage(file, "", setProgress);
      setItems((prev) => [media, ...prev.filter((p) => p.id !== media.id)]);
      choose(media);
      setTab("library");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
    }
  };

  const tabBtn = (t: "upload" | "library", text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={`min-h-11 flex-1 rounded-lg px-4 text-sm font-semibold transition sm:flex-none ${
        tab === t ? "bg-white text-brand-green shadow-sm ring-1 ring-admin-border" : "text-zinc-600 hover:text-ink"
      }`}
    >
      {text}
    </button>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="xl"
      footer={
        <>
          {selected && (
            <div className="mr-auto w-full sm:w-80">
              <label htmlFor="media-alt" className="sr-only">
                Alternative text
              </label>
              <input
                id="media-alt"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Alt text: describe the image"
                className={input}
              />
            </div>
          )}
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onSelect({ ...selected, alt: alt.trim() })}
            className={btnPrimary}
          >
            {buttonLabel}
          </button>
        </>
      }
    >
      <div role="tablist" className="mb-4 flex gap-1 rounded-xl bg-zinc-100 p-1 sm:inline-flex">
        {tabBtn("upload", "Upload files")}
        {tabBtn("library", "Media Library")}
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {tab === "upload" ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragging
              ? "border-brand-green bg-brand-green/5"
              : "border-zinc-300 hover:border-brand-green/60 hover:bg-zinc-50"
          }`}
        >
          {progress !== null ? (
            <>
              <Loader2 className="size-8 animate-spin text-brand-green" />
              <span className="text-[15px] font-semibold">Uploading… {progress}%</span>
              <span className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200">
                <span className="block h-full bg-brand-green transition-[width]" style={{ width: `${progress}%` }} />
              </span>
            </>
          ) : (
            <>
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-green/10 text-brand-green">
                <ImagePlus className="size-7" />
              </span>
              <span className="text-[15px] font-semibold">Tap to take a photo or choose an image</span>
              <span className="text-sm text-muted">or drag a file here · JPG, PNG, WebP or GIF · up to 20 MB</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={progress !== null}
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      ) : (
        <>
          {items.length === 0 && !loading ? (
            <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center">
              <p className="text-[15px] font-semibold">No images yet</p>
              <p className={helpText}>Upload your first image to start your media library.</p>
              <button type="button" onClick={() => setTab("upload")} className={`${btnPrimary} mt-4`}>
                Upload files
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {items.map((m) => {
                const isSel = selected?.id === m.id;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => choose(m)}
                      aria-pressed={isSel}
                      aria-label={m.alt || "Image"}
                      className={`relative block aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 ring-offset-2 transition ${
                        isSel ? "ring-4 ring-brand-green" : "hover:ring-2 hover:ring-zinc-300"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes */}
                      <img
                        src={cldUrl(m.url, "w_300,h_300,c_fill,f_auto,q_auto")}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                      {isSel && (
                        <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-brand-green text-white">
                          <Check className="size-4" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {(hasMore || loading) && items.length > 0 && (
            <div className="mt-4 flex justify-center">
              <button type="button" onClick={() => void loadMore()} disabled={loading} className={btnSecondary}>
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
          {selected && (
            <p className={`${helpText} mt-4`}>
              <span className={label + " inline"}>Tip:</span> add alt text below. It describes the image for people
              using screen readers and helps search engines.
            </p>
          )}
        </>
      )}
    </Modal>
  );
}
