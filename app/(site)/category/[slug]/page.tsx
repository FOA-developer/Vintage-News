import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryArchive, getLatest } from "@/lib/public/queries";
import { getSettings } from "@/lib/settings/get";
import { absoluteUrl, shareImage } from "@/lib/public/share";
import { siteConfig } from "@/lib/site";
import { ArchiveView } from "@/components/site/ArchiveView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
const pageOf = async (sp: Props["searchParams"]) => Math.max(1, Math.floor(Number((await sp).page)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await pageOf(searchParams);
  const [data, { seo }] = await Promise.all([getCategoryArchive(slug, page), getSettings()]);
  if (!data) return { title: "Page not found" };
  const description = data.term.description || `The latest ${data.term.name.toLowerCase()} news from ${siteConfig.name}.`;
  const image = shareImage({ settingsImage: seo.shareImage.url, alt: siteConfig.name });
  const path = `/category/${data.term.slug}${page > 1 ? `?page=${page}` : ""}`;
  return {
    title: `${data.term.name} News${page > 1 ? ` (page ${page})` : ""}`,
    description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: "en_NG",
      title: `${data.term.name} | ${siteConfig.name}`,
      description,
      url: absoluteUrl(path),
      images: [image],
    },
    twitter: { card: "summary_large_image", title: `${data.term.name} | ${siteConfig.name}`, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [data, latest] = await Promise.all([getCategoryArchive(slug, await pageOf(searchParams)), getLatest(8)]);
  if (!data) notFound();
  return <ArchiveView data={data} kind="category" basePath={`/category/${data.term.slug}`} latest={latest} />;
}
