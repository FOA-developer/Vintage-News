import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTagArchive, getLatest } from "@/lib/public/queries";
import { getSettings } from "@/lib/settings/get";
import { absoluteUrl, shareImage } from "@/lib/public/share";
import { siteConfig } from "@/lib/site";
import { ArchiveView } from "@/components/site/ArchiveView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
const pageOf = async (sp: Props["searchParams"]) => Math.max(1, Math.floor(Number((await sp).page)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await pageOf(searchParams);
  const [data, { seo }] = await Promise.all([getTagArchive(slug, page), getSettings()]);
  if (!data) return { title: "Page not found" };
  const description = data.term.description || `Stories tagged ${data.term.name} from ${siteConfig.name}.`;
  const image = shareImage({ settingsImage: seo.shareImage.url, alt: siteConfig.name });
  const path = `/tag/${data.term.slug}${page > 1 ? `?page=${page}` : ""}`;
  return {
    title: `${data.term.name}${page > 1 ? ` (page ${page})` : ""}`,
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: seo.noindexTags ? { index: false, follow: true } : undefined,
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

export default async function TagPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [data, latest] = await Promise.all([getTagArchive(slug, await pageOf(searchParams)), getLatest(8)]);
  if (!data) notFound();
  return <ArchiveView data={data} kind="tag" basePath={`/tag/${data.term.slug}`} latest={latest} />;
}
