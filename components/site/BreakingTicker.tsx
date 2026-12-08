import Link from "next/link";
import { Zap } from "lucide-react";
import type { PostCard } from "@/lib/public/types";
import { postPath } from "@/lib/posts/url";

/** Scrolling "Breaking News" strip (pauses on hover/focus; static for reduced-motion users). */
export function BreakingTicker({ posts }: { posts: PostCard[] }) {
  if (!posts.length) return null;
  const items = posts.map((p) => (
    <li key={p.id} className="flex items-center gap-3 pr-10">
      <span className="size-1.5 shrink-0 rounded-full bg-red-600" aria-hidden="true" />
      <Link
        href={postPath(p.slug)}
        className="font-medium whitespace-nowrap text-ink hover:text-red-700 hover:underline"
      >
        {p.title}
      </Link>
    </li>
  ));
  return (
    <section aria-label="Breaking news" className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-stretch px-0 sm:px-4">
        <p className="flex shrink-0 items-center gap-1.5 bg-red-600 px-3 py-2 text-[12px] font-bold tracking-wider text-white uppercase">
          <Zap className="size-3.5" aria-hidden="true" />
          Breaking
        </p>
        <div className="ticker group relative min-w-0 flex-1 overflow-hidden py-2 pl-3 text-[14px]">
          <ul className="ticker-track flex w-max group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]">
            {items}
            {/* Second copy so the loop is seamless; hidden from screen readers. */}
            {posts.length > 0 && (
              <li aria-hidden="true" className="contents">
                <ul className="flex" inert>
                  {items}
                </ul>
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
