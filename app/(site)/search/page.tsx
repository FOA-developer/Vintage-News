import type { Metadata } from "next";
import Form from "next/form";
import { Search } from "lucide-react";
import { getLatest, searchPosts } from "@/lib/public/queries";
import { AdSlot } from "@/components/site/AdSlot";
import { LatestList, StoryRow } from "@/components/site/cards";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SitePagination } from "@/components/site/SitePagination";

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Search results for “${q.slice(0, 60)}”` : "Search", robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const [results, latest] = await Promise.all([q ? searchPosts(q, page) : null, getLatest(8)]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <SectionHeading as="h1" title="Search" />
          <Form action="/search" role="search" className="flex gap-2">
            <label htmlFor="search-q" className="sr-only">
              Search news
            </label>
            <input
              id="search-q"
              type="search"
              name="q"
              defaultValue={q}
              autoFocus={!q}
              placeholder="Search news by headline…"
              className="h-12 min-w-0 flex-1 rounded-md border border-zinc-300 px-4 text-base outline-none focus:border-brand-green focus:ring-2 focus:ring-brand-green/20"
            />
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-brand-green px-5 font-bold text-white hover:bg-brand-green-bright"
            >
              <Search className="size-5" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <span className="sr-only sm:hidden">Search</span>
            </button>
          </Form>

          {results && (
            <>
              <p className="mt-5 mb-6 text-[15px] text-zinc-700" role="status">
                {results.total === 0 ? (
                  <>
                    No stories found for <strong>“{q}”</strong>. Try fewer or different words.
                  </>
                ) : (
                  <>
                    {results.total} {results.total === 1 ? "story" : "stories"} found for <strong>“{q}”</strong>
                  </>
                )}
              </p>
              <h2 className="sr-only">Results</h2>
              <div className="space-y-6">
                {results.posts.map((p) => (
                  <StoryRow key={p.id} post={p} showExcerpt />
                ))}
              </div>
              <SitePagination
                page={results.page}
                totalPages={results.totalPages}
                href={(n) => `/search?q=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ""}`}
              />
            </>
          )}
        </div>
        <aside className="space-y-8" aria-label="More news">
          <LatestList posts={latest} />
          <AdSlot size="rectangle" className="hidden lg:block" />
        </aside>
      </div>
    </div>
  );
}
