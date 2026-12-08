import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatDate, formatLongDate } from "@/lib/dates";
import { postUrl } from "@/lib/posts/url";
import type { ArticleData, PostCard } from "@/lib/public/types";
import { siteConfig } from "@/lib/site";
import { termPath } from "@/lib/terms/types";
import { AdSlot } from "./AdSlot";
import { LatestList, StoryCard } from "./cards";
import { PostImage } from "./PostImage";
import { SectionHeading } from "./SectionHeading";
import { ShareButtons } from "./ShareButtons";

export function ArticleView({ post, related, latest }: { post: ArticleData; related: PostCard[]; latest: PostCard[] }) {
  const category = post.categories[0] ?? null;
  const url = postUrl(post.slug);
  const updated = Date.parse(post.updatedAt) - Date.parse(post.publishedAt) > 30 * 60_000;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.seo.metaDescription || post.excerpt || undefined,
    image: post.image ? [post.image.url] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: [{ "@type": "Person", name: post.author }],
    publisher: {
      "@type": "NewsMediaOrganization",
      name: siteConfig.name,
      logo: { "@type": "ImageObject", url: new URL(siteConfig.logo, siteConfig.url).toString() },
    },
    mainEntityOfPage: url,
    articleSection: category?.name,
    keywords: post.tags.map((t) => t.name).join(", ") || undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-3 text-[13px] text-muted">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href="/" className="inline-block py-1.5 hover:text-brand-green">
                  Home
                </Link>
              </li>
              {category && (
                <li className="flex items-center gap-1">
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                  <Link
                    href={termPath("category", category.slug)}
                    className="inline-block py-1.5 hover:text-brand-green"
                  >
                    {category.name}
                  </Link>
                </li>
              )}
            </ol>
          </nav>

          <header>
            <div className="flex flex-wrap items-center gap-2">
              {post.isBreaking && (
                <span className="bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">
                  Breaking
                </span>
              )}
              {category && (
                <Link
                  href={termPath("category", category.slug)}
                  className="text-[12px] font-bold tracking-[0.14em] text-brand-green uppercase hover:underline"
                >
                  {category.name}
                </Link>
              )}
            </div>
            <h1 className="mt-2 font-headline text-[30px] leading-[1.12] font-bold text-ink sm:text-[40px] lg:text-[44px]">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mt-3 font-headline text-[19px] leading-snug text-zinc-600 sm:text-[21px]">{post.excerpt}</p>
            )}
            <div className="mt-5 flex flex-col gap-4 border-y border-zinc-200 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[14px] text-zinc-700">
                By <span className="font-bold text-ink">{post.author}</span>
                <span className="mx-2 text-zinc-300">|</span>
                <time dateTime={post.publishedAt}>{formatLongDate(post.publishedAt)}</time>
                {updated && (
                  <span className="block text-[13px] text-muted sm:inline sm:before:mx-2 sm:before:content-['·']">
                    Updated <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
                  </span>
                )}
              </p>
              <ShareButtons title={post.title} url={url} />
            </div>
          </header>

          {post.image && (
            <figure className="mt-6">
              <PostImage image={post.image} sizes="(min-width: 1024px) 860px, 100vw" priority className="rounded-sm" />
              {post.image.alt && (
                <figcaption className="mt-2 border-l-2 border-brand-gold pl-3 text-[13.5px] text-zinc-600">
                  {post.image.alt}
                </figcaption>
              )}
            </figure>
          )}

          <div
            className="post-content mt-6 max-w-[720px] text-[17.5px] leading-[1.75] text-[#1c1c1c]"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          <AdSlot size="rectangle" className="my-8 lg:hidden" />

          {post.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-5">
              <span className="mr-1 text-[12px] font-bold tracking-[0.12em] text-muted uppercase">Tags</span>
              {post.tags.map((t) => (
                <Link
                  key={t.slug}
                  href={termPath("tag", t.slug)}
                  className="inline-flex min-h-9 items-center rounded-full border border-zinc-300 px-3.5 text-[13.5px] hover:border-brand-green hover:text-brand-green"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6">
            <ShareButtons title={post.title} url={url} />
          </div>

          {related.length > 0 && (
            <section aria-labelledby="related" className="mt-12">
              <SectionHeading id="related" title="Related stories" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
                {related.map((p) => (
                  <StoryCard key={p.id} post={p} sizes="(min-width: 768px) 220px, 50vw" />
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="space-y-8" aria-label="More news">
          <LatestList posts={latest} />
          <div className="lg:sticky lg:top-16">
            <AdSlot size="rectangle" className="hidden lg:block" />
          </div>
        </aside>
      </div>
    </div>
  );
}
