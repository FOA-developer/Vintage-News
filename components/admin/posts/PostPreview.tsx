"use client";

import { useEffect, useState } from "react";
import { Eye, X } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary-url";
import { formatLongDate } from "@/lib/dates";
import type { PostEditData } from "@/lib/posts/types";
import { BrandLogo } from "@/components/BrandLogo";
import { siteConfig } from "@/lib/site";
import type { EditorState } from "./editor/state";

type Shown = Pick<
  EditorState,
  "title" | "content" | "featuredImage" | "publishedAt" | "categories" | "tags" | "excerpt"
>;
const FRESH_MS = 10 * 60 * 1000;

/**
 * Article-style preview. Uses the editor's latest (possibly unsaved) state when it was just
 * handed over from the editor; otherwise the saved post. The real article page comes in Phase 7.
 */
export function PostPreview({ post, categoryNames }: { post: PostEditData; categoryNames: Record<string, string> }) {
  const [shown, setShown] = useState<Shown>(post);
  const [author, setAuthor] = useState(post.authorName);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(`vnn:preview:${post.id}`);
        if (!raw) return;
        const data = JSON.parse(raw) as { state: EditorState; authorName: string; at: number };
        if (Date.now() - data.at < FRESH_MS) {
          setShown(data.state);
          setAuthor(data.authorName || post.authorName);
        }
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, [post]);

  const category = shown.categories.map((id) => categoryNames[id]).find(Boolean);

  return (
    <div className="min-h-dvh bg-white font-sans text-ink">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-amber-100 px-4 py-2 text-[13.5px] text-amber-950">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Eye className="size-4" /> Preview: not visible to the public
        </span>
        <button
          type="button"
          onClick={() => window.close()}
          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 hover:bg-amber-200"
        >
          <X className="size-4" /> Close
        </button>
      </div>
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <BrandLogo size={40} />
          <span className="font-headline text-lg font-bold">{siteConfig.name}</span>
        </div>
        <div className="h-2 bg-brand-green" />
      </header>
      <article className="mx-auto max-w-3xl px-4 py-8">
        {category && <p className="mb-3 text-[13px] font-bold tracking-wider text-brand-green uppercase">{category}</p>}
        <h1 className="font-headline text-3xl leading-tight font-bold sm:text-[42px]">{shown.title || "(no title)"}</h1>
        {shown.excerpt && <p className="mt-3 text-lg text-zinc-600">{shown.excerpt}</p>}
        <p className="mt-4 border-b border-zinc-200 pb-4 text-[14px] text-muted">
          By <strong className="text-ink">{author}</strong> ·{" "}
          {shown.publishedAt ? formatLongDate(shown.publishedAt) : "Not published yet"}
        </p>
        {shown.featuredImage?.url && (
          <figure className="mt-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- preview only */}
            <img
              src={cldUrl(shown.featuredImage.url, "w_1200,c_limit,f_auto,q_auto")}
              alt={shown.featuredImage.alt}
              className="w-full rounded-md"
            />
          </figure>
        )}
        <div className="post-content mt-6" dangerouslySetInnerHTML={{ __html: shown.content }} />
        {shown.tags.length > 0 && (
          <p className="mt-8 flex flex-wrap gap-2 border-t border-zinc-200 pt-5">
            {shown.tags.map((t) => (
              <span key={t} className="rounded-full bg-zinc-100 px-3 py-1 text-[13px]">
                {t}
              </span>
            ))}
          </p>
        )}
      </article>
    </div>
  );
}
