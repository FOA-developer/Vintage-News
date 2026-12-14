import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { postPath } from "@/lib/posts/url";
import { absoluteUrl, cardText, shareImage } from "@/lib/public/share";
import { getArticle, getLatest, getRelated, getStaticPage, textSnippet } from "@/lib/public/queries";
import { getDefaultPage } from "@/lib/public/default-pages";
import { getSettings } from "@/lib/settings/get";
import { siteConfig } from "@/lib/site";
import { ArticleView } from "@/components/site/ArticleView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getArticle(slug);
  const settings = await getSettings();
  if (post) {
    // Share card (WhatsApp, Facebook, X, Telegram, LinkedIn…): built here on the server from the article.
    const title = post.seo.metaTitle || post.title;
    const description = cardText(post.seo.metaDescription || post.excerpt || textSnippet(post.content, 200));
    const url = absoluteUrl(postPath(post.slug));
    const image = shareImage({ image: post.image?.url, settingsImage: settings.seo.shareImage.url, alt: post.image?.alt || post.title });
    return {
      title: { absolute: post.seo.metaTitle || `${post.title} | ${siteConfig.name}` },
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "article",
        siteName: siteConfig.name,
        locale: "en_NG",
        title,
        description,
        url,
        images: [image],
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt,
        authors: [post.author],
        section: post.categories[0]?.name,
        tags: post.tags.map((t) => t.name),
      },
      twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
    };
  }
  const page = (await getStaticPage(slug)) ?? getDefaultPage(slug, settings);
  if (page) {
    const title = page.seo?.metaTitle || page.title;
    const description = cardText(page.seo?.metaDescription || textSnippet(page.content, 200));
    const url = absoluteUrl(`/${page.slug}`);
    const image = shareImage({ settingsImage: settings.seo.shareImage.url, alt: siteConfig.name });
    return {
      title: page.seo?.metaTitle ? { absolute: page.seo.metaTitle } : page.title,
      description,
      alternates: { canonical: url },
      openGraph: { type: "website", siteName: siteConfig.name, locale: "en_NG", title, description, url, images: [image] },
      twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
    };
  }
  return { title: "Page not found" };
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;
  const post = await getArticle(slug);
  if (post) {
    const [related, latest] = await Promise.all([getRelated(post.id, post.categories[0]?.slug ?? null), getLatest(8)]);
    return <ArticleView post={post} related={related} latest={latest.filter((p) => p.id !== post.id).slice(0, 7)} />;
  }

  // Static pages (About Us, …) share the same short addresses: a page published in the admin wins, else a built-in one.
  const page = (await getStaticPage(slug)) ?? getDefaultPage(slug, await getSettings());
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
