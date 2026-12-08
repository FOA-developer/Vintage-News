"use client";

import Link from "next/link";
import { ExternalLink, PenLine } from "lucide-react";
import { formatRelative } from "@/lib/dates";
import { postPath } from "@/lib/posts/url";
import type { PostCard } from "@/lib/public/types";
import { Postbox } from "@/components/admin/ui/Postbox";
import { btnPrimary, btnSecondary, wpLink } from "@/components/admin/ui/styles";
import { PostImage } from "@/components/site/PostImage";

/**
 * "Live on your site": the latest published stories, drawn the way readers see them
 * (photo, section, headline, summary), so the newsroom can check how a post looks once it's out.
 */
export function SitePreviewBox({ posts, now }: { posts: PostCard[]; now: string }) {
  return (
    <Postbox title="Live on your site">
      {posts.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-[15px] font-semibold">Nothing is live yet</p>
          <p className="mt-1 text-[14px] text-muted">Published stories will appear here the way readers see them.</p>
          <Link href="/admin/posts/new" className={`${btnPrimary} mt-3`}>
            <PenLine className="size-4" />
            Write a post
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-4 text-[14px] text-muted">The latest published stories, as they appear to readers.</p>
          <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((p) => (
              <li key={p.id} className="flex min-w-0 flex-col">
                <PostImage
                  image={p.image}
                  sizes="(min-width: 1280px) 320px, (min-width: 640px) 45vw, 100vw"
                  className="rounded-md"
                />
                <div className="mt-3 flex flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.isBreaking && (
                      <span className="bg-red-600 px-1.5 py-0.5 text-[10.5px] font-bold tracking-wider text-white uppercase">
                        Breaking
                      </span>
                    )}
                    {p.category && (
                      <span className="text-[11.5px] font-bold tracking-[0.14em] text-brand-green uppercase">
                        {p.category.name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-headline text-[18px] leading-snug font-bold text-ink">{p.title}</h3>
                  {p.excerpt && <p className="mt-1.5 line-clamp-2 text-[14px] text-zinc-600">{p.excerpt}</p>}
                  <p className="mt-1.5 text-[12.5px] text-muted">
                    By {p.author} ·{" "}
                    <time dateTime={p.publishedAt}>{formatRelative(p.publishedAt, Date.parse(now))}</time>
                  </p>
                  <div className="mt-3 flex gap-2">
                    <a
                      href={postPath(p.slug)}
                      target="_blank"
                      rel="noopener"
                      className={`${btnSecondary} flex-1 sm:flex-none`}
                      aria-label={`View “${p.title}” on the site`}
                    >
                      <ExternalLink className="size-4" />
                      View
                    </a>
                    <Link
                      href={`/admin/posts/${p.id}/edit`}
                      className={`${btnSecondary} flex-1 sm:flex-none`}
                      aria-label={`Edit “${p.title}”`}
                    >
                      <PenLine className="size-4" />
                      Edit
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className={`${wpLink} mt-5 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-medium`}
          >
            Open the homepage <ExternalLink className="size-3.5" />
          </a>
        </>
      )}
    </Postbox>
  );
}
