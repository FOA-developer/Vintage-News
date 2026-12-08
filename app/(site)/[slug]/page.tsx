import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cldUrl } from "@/lib/cloudinary-url";
import { getArticle, getLatest, getRelated, getStaticPage, textSnippet } from "@/lib/public/queries";
import { siteConfig } from "@/lib/site";
import { ArticleView } from "@/components/site/ArticleView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getArticle(slug);
  if (post) {
    const description = post.seo.metaDescription || post.excerpt || textSnippet(post.content, 160);
    const image = post.image
      ? cldUrl(post.image.url, "w_1200,h_630,c_fill,g_auto,f_jpg,q_auto")
      : new URL(siteConfig.logo, siteConfig.url).toString();
    return {
      title: { absolute: post.seo.metaTitle || `${post.title} | ${siteConfig.name}` },
      description,
      alternates: { canonical: `/${post.slug}` },
      openGraph: {
        type: "article",
        siteName: siteConfig.name,
        title: post.seo.metaTitle || post.title,
        description,
        url: `/${post.slug}`,
        images: [{ url: image, width: 1200, height: 630, alt: post.image?.alt || post.title }],
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt,
        authors: [post.author],
        section: post.categories[0]?.name,
        tags: post.tags.map((t) => t.name),
      },
      twitter: { card: "summary_large_image", title: post.seo.metaTitle || post.title, description, images: [image] },
    };
  }
  const page = await getStaticPage(slug);
  if (page)
    return {
      title: page.title,
      description: textSnippet(page.content, 160),
      alternates: { canonical: `/${page.slug}` },
    };
  return { title: "Page not found" };
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;
  const post = await getArticle(slug);
  if (post) {
    const [related, latest] = await Promise.all([getRelated(post.id, post.categories[0]?.slug ?? null), getLatest(8)]);
    return <ArticleView post={post} related={related} latest={latest.filter((p) => p.id !== post.id).slice(0, 7)} />;
  }

  // Static pages (About, Contact, Advertise…) share the same short addresses.
  const page = await getStaticPage(slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="border-b-2 border-brand-green pb-3 font-headline text-[32px] leading-tight font-bold sm:text-[40px]">
        {page.title}
      </h1>
      <div
        className="post-content mt-6 text-[17px] leading-[1.75]"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />
    </article>
  );
}
