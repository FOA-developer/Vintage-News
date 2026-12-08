import Link from "next/link";
import { formatDate, formatRelative } from "@/lib/dates";
import { postPath } from "@/lib/posts/url";
import { termPath } from "@/lib/terms/types";
import type { PostCard } from "@/lib/public/types";
import { PostImage } from "./PostImage";

export function CategoryLabel({ post, className = "" }: { post: PostCard; className?: string }) {
  if (!post.category) return null;
  return (
    <Link
      href={termPath("category", post.category.slug)}
      className={`relative z-10 -my-1.5 inline-block py-1.5 text-[11.5px] font-bold tracking-[0.14em] text-brand-green uppercase hover:text-brand-green-bright ${className}`}
    >
      {post.category.name}
    </Link>
  );
}

function Time({ iso, relative = false, className = "" }: { iso: string; relative?: boolean; className?: string }) {
  return (
    <time dateTime={iso} className={`text-[12.5px] text-muted ${className}`}>
      {relative ? formatRelative(iso) : formatDate(iso)}
    </time>
  );
}

/** Whole card is clickable via the title link's stretched ::after; the category link sits above it. */
const stretched = "after:absolute after:inset-0 after:content-['']";

/** The big top story. */
export function LeadStory({ post }: { post: PostCard }) {
  return (
    <article className="group relative">
      <PostImage image={post.image} sizes="(min-width: 1024px) 640px, 100vw" priority className="rounded-sm" />
      <div className="mt-3">
        <CategoryLabel post={post} />
        <h2 className="mt-1 font-headline text-[26px] leading-[1.15] font-bold text-ink sm:text-[34px]">
          <Link href={postPath(post.slug)} className={`hover:text-brand-green ${stretched}`}>
            {post.title}
          </Link>
        </h2>
        {post.excerpt && (
          <p className="mt-2 line-clamp-3 text-[15.5px] leading-relaxed text-zinc-700">{post.excerpt}</p>
        )}
        <p className="mt-2 text-[12.5px] text-muted">
          By <span className="font-semibold text-ink">{post.author}</span> · <Time iso={post.publishedAt} relative />
        </p>
      </div>
    </article>
  );
}

/** Image on top, headline below. */
export function StoryCard({
  post,
  sizes = "(min-width: 1024px) 300px, 50vw",
  showExcerpt = false,
}: {
  post: PostCard;
  sizes?: string;
  showExcerpt?: boolean;
}) {
  return (
    <article className="group relative">
      <PostImage image={post.image} sizes={sizes} className="rounded-sm" />
      <div className="mt-2.5">
        <CategoryLabel post={post} />
        <h3 className="mt-0.5 font-headline text-[17px] leading-snug font-bold text-ink">
          <Link href={postPath(post.slug)} className={`hover:text-brand-green ${stretched}`}>
            {post.title}
          </Link>
        </h3>
        {showExcerpt && post.excerpt && <p className="mt-1.5 line-clamp-2 text-[14px] text-zinc-600">{post.excerpt}</p>}
        <Time iso={post.publishedAt} relative className="mt-1 block" />
      </div>
    </article>
  );
}

/** Small thumbnail on the left, headline on the right. */
export function StoryRow({
  post,
  showExcerpt = false,
  showCategory = true,
  compact = false,
}: {
  post: PostCard;
  showExcerpt?: boolean;
  showCategory?: boolean;
  /** Narrow columns: small thumbnail and headline at every screen size. */
  compact?: boolean;
}) {
  return (
    <article className="group relative flex gap-3 sm:gap-4">
      <PostImage
        image={post.image}
        sizes="(min-width: 640px) 200px, 112px"
        aspect="aspect-[4/3]"
        className="w-28 shrink-0 rounded-sm sm:w-48"
      />
      <div className="min-w-0 flex-1">
        {showCategory && <CategoryLabel post={post} />}
        <h3 className={`font-headline text-[16px] leading-snug font-bold text-ink ${compact ? "" : "sm:text-[19px]"}`}>
          <Link href={postPath(post.slug)} className={`hover:text-brand-green ${stretched}`}>
            {post.title}
          </Link>
        </h3>
        {showExcerpt && post.excerpt && (
          <p className="mt-1.5 line-clamp-2 hidden text-[14.5px] text-zinc-600 sm:block">{post.excerpt}</p>
        )}
        <p className="mt-1 text-[12.5px] text-muted">
          {!compact && <span className="hidden sm:inline">By {post.author} · </span>}
          <Time iso={post.publishedAt} relative />
        </p>
      </div>
    </article>
  );
}

/** A plain headline with byline and date (stacked lists in category blocks). */
export function HeadlineItem({ post }: { post: PostCard }) {
  return (
    <article className="group relative border-t border-zinc-200 py-3 first:border-t-0 first:pt-0">
      <h3 className="font-headline text-[16px] leading-snug font-bold text-ink">
        <Link href={postPath(post.slug)} className={`hover:text-brand-green ${stretched}`}>
          {post.title}
        </Link>
      </h3>
      <p className="mt-1 text-[12.5px] text-muted">
        By {post.author} · <Time iso={post.publishedAt} />
      </p>
    </article>
  );
}

/** "Latest News" list with relative times. */
export function LatestList({ posts, title = "Latest News" }: { posts: PostCard[]; title?: string }) {
  return (
    <section aria-labelledby="latest-heading">
      <h2
        id="latest-heading"
        className="mb-3 flex items-center gap-2 border-b-2 border-brand-green pb-2 text-[13px] font-bold tracking-[0.12em] text-ink uppercase"
      >
        <span className="size-2 animate-pulse rounded-full bg-red-600 motion-reduce:animate-none" aria-hidden="true" />
        {title}
      </h2>
      <ol>
        {posts.map((p) => (
          <li key={p.id} className="group relative border-b border-zinc-200 py-3 last:border-0">
            <time dateTime={p.publishedAt} className="text-[12px] font-semibold text-brand-green">
              {formatRelative(p.publishedAt)}
            </time>
            <h3 className="mt-0.5 font-headline text-[15.5px] leading-snug font-semibold text-ink">
              <Link href={postPath(p.slug)} className={`hover:text-brand-green ${stretched}`}>
                {p.title}
              </Link>
            </h3>
          </li>
        ))}
      </ol>
    </section>
  );
}
