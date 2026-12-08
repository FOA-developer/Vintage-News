"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, Upload } from "lucide-react";
import type { MediaItem } from "@/lib/posts/types";
import { btnPrimary } from "@/components/admin/ui/styles";
import { MAX_UPLOAD_BYTES, uploadImage } from "./upload";

type Job = { key: string; name: string; progress: number; status: "uploading" | "done" | "error"; error?: string };

/**
 * WordPress's "Drop files to upload / Select Files" area. Several files at once, each with its
 * own progress bar. On phones "Select Files" offers the camera and the photo gallery.
 */
export function Uploader({ onUploaded }: { onUploaded: (item: MediaItem) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);

  const update = (key: string, patch: Partial<Job>) =>
    setJobs((js) => js.map((j) => (j.key === key ? { ...j, ...patch } : j)));

  const start = (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`;
      setJobs((js) => [{ key, name: file.name, progress: 0, status: "uploading" }, ...js]);
      uploadImage(file, "", (p) => update(key, { progress: p }))
        .then((item) => {
          update(key, { status: "done", progress: 100 });
          onUploaded(item);
        })
        .catch((err: unknown) =>
          update(key, { status: "error", error: err instanceof Error ? err.message : "Upload failed." }),
        );
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) start(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition ${
          dragging ? "border-brand-green bg-brand-green/5" : "border-zinc-300 bg-white"
        }`}
      >
        <span className="mb-3 flex size-14 items-center justify-center rounded-full bg-brand-cream text-brand-green">
          <ImagePlus className="size-6" />
        </span>
        <p className="hidden text-[16px] font-semibold sm:block">Drop images here to upload</p>
        <p className="my-2 hidden text-[14px] text-muted sm:block">or</p>
        <button type="button" onClick={() => inputRef.current?.click()} className={btnPrimary}>
          <Upload className="size-4" />
          Select Files
        </button>
        <p className="mt-3 text-[13px] text-muted">
          Take a photo or choose from your gallery. JPG, PNG, WebP or GIF, up to {MAX_UPLOAD_BYTES / 1024 / 1024} MB
          each. Big photos are resized automatically.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Select images to upload"
          onChange={(e) => {
            if (e.target.files?.length) start(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {jobs.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {jobs.map((j) => (
            <li key={j.key} className="rounded-lg border border-admin-border bg-white px-3.5 py-2.5 text-[14px]">
              <div className="flex items-center gap-2.5">
                {j.status === "uploading" && <Loader2 className="size-4 shrink-0 animate-spin text-brand-green" />}
                {j.status === "done" && <CheckCircle2 className="size-4 shrink-0 text-wp-success" />}
                {j.status === "error" && <AlertCircle className="size-4 shrink-0 text-wp-error" />}
                <span className="min-w-0 flex-1 truncate">{j.name}</span>
                <span className="shrink-0 text-[13px] text-muted">
                  {j.status === "uploading" ? `${j.progress}%` : j.status === "done" ? "Uploaded" : "Failed"}
                </span>
              </div>
              {j.status === "uploading" && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-200">
                  <div className="h-full bg-brand-green transition-all" style={{ width: `${j.progress}%` }} />
                </div>
              )}
              {j.error && <p className="mt-1 text-[13px] text-wp-error">{j.error}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
