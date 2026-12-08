import type { Metadata } from "next";
import { getHomeData } from "@/lib/public/queries";
import { siteConfig } from "@/lib/site";
import { termPath } from "@/lib/terms/types";
import { AdSlot } from "@/components/site/AdSlot";
import { HeadlineItem, LatestList, LeadStory, StoryCard, StoryRow } from "@/components/site/cards";
import { Newsletter } from "@/components/site/Newsletter";
import { SectionHeading } from "@/components/site/SectionHeading";
import { StayConnected } from "@/components/site/StayConnected";
import type { HomeSection } from "@/lib/public/types";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} | ${siteConfig.tagline}` },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    url: "/",
    images: [siteConfig.logo],
  },
};

function SectionBlock({ section }: { section: HomeSection }) {
  const [first, ...rest] = section.posts;
  return (
    <section aria-labelledby={`sec-${section.slug}`}>
      <SectionHeading id={`sec-${section.slug}`} title={section.name} href={termPath("category", section.slug)} />
      <div className="grid gap-6 md:grid-cols-2">
        <StoryCard post={first} sizes="(min-width: 1024px) 300px, (min-width: 768px) 50vw, 100vw" showExcerpt />
        <div>
          {rest.map((p) => (
            <HeadlineItem key={p.id} post={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const { lead, topStories, latest, sections } = await getHomeData();
  const pairs: HomeSection[][] = [];
  for (let i = 0; i < sections.length; i += 2) pairs.push(sections.slice(i, i + 2));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: new URL(siteConfig.logo, siteConfig.url).toString(),
    slogan: siteConfig.tagline,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="sr-only">{siteConfig.name}: latest Nigerian news</h1>

      {!lead ? (
        <p className="py-24 text-center text-lg text-muted">No stories have been published yet. Check back soon.</p>
      ) : (
        <>
          {/* Top News */}
          <section aria-labelledby="top-news" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <SectionHeading id="top-news" title="Top News" />
              <div className="grid gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <LeadStory post={lead} />
                <div className="space-y-5">
                  {topStories.map((p) => (
                    <StoryRow key={p.id} post={p} compact />
                  ))}
                </div>
              </div>
            </div>
            <aside className="space-y-6" aria-label="Latest news">
              <LatestList posts={latest} />
              <AdSlot size="rectangle" />
            </aside>
          </section>

          <AdSlot size="billboard" className="mt-10 hidden md:block" />
          <AdSlot size="mobile" className="mt-8 md:hidden" />

          {/* Category blocks: two per row on desktop, with banners between rows */}
          <div className="mt-10 space-y-12">
            {pairs.map((pair, i) => (
              <div key={pair[0].slug} className="space-y-12">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
                  {pair.map((s) => (
                    <SectionBlock key={s.slug} section={s} />
                  ))}
                </div>
                {i === 0 && <StayConnected />}
                {i === 1 && <Newsletter />}
                {i === 2 && <AdSlot size="billboard" className="hidden md:block" />}
              </div>
            ))}
            {pairs.length < 1 && <StayConnected />}
            {pairs.length < 2 && <Newsletter />}
          </div>
        </>
      )}
    </div>
  );
}
