import type { ArchivePage, PostCard } from "@/lib/public/types";
import { AdSlot } from "./AdSlot";
import { LatestList, LeadStory, StoryRow } from "./cards";
import { SectionHeading } from "./SectionHeading";
import { SitePagination } from "./SitePagination";

/** Category / tag archive: heading, (page 1) a lead story, then a paginated list. */
export function ArchiveView({
  data,
  kind,
  basePath,
  latest,
}: {
  data: ArchivePage;
  kind: "category" | "tag";
  basePath: string;
  latest: PostCard[];
}) {
  const [first, ...rest] = data.posts;
  const showLead = data.page === 1 && !!first;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <SectionHeading as="h1" title={kind === "tag" ? `Tag: ${data.term.name}` : data.term.name} />
          {data.term.description && <p className="-mt-1 mb-5 text-[15.5px] text-zinc-600">{data.term.description}</p>}
          {data.posts.length === 0 ? (
            <p className="py-16 text-center text-muted">No stories here yet.</p>
          ) : (
            <>
              {showLead && (
                <div className="mb-8">
                  <LeadStory post={first} />
                </div>
              )}
              <div className="space-y-6">
                {(showLead ? rest : data.posts).map((p, i) => (
                  <div key={p.id}>
                    <StoryRow post={p} showExcerpt showCategory={kind === "tag"} />
                    {i === 4 && <AdSlot size="mobile" className="mt-6 md:hidden" />}
                  </div>
                ))}
              </div>
            </>
          )}
          <p className="mt-6 text-center text-[13px] text-muted">
            Page {data.page} of {data.totalPages} · {data.total} {data.total === 1 ? "story" : "stories"}
          </p>
          <SitePagination
            page={data.page}
            totalPages={data.totalPages}
            href={(n) => (n > 1 ? `${basePath}?page=${n}` : basePath)}
          />
        </div>
        <aside className="space-y-8" aria-label="More news">
          <LatestList posts={latest} />
          <AdSlot size="rectangle" className="hidden lg:block" />
        </aside>
      </div>
    </div>
  );
}
