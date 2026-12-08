import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryArchive, getLatest } from "@/lib/public/queries";
import { siteConfig } from "@/lib/site";
import { ArchiveView } from "@/components/site/ArchiveView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
const pageOf = async (sp: Props["searchParams"]) => Math.max(1, Math.floor(Number((await sp).page)) || 1);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await pageOf(searchParams);
  const data = await getCategoryArchive(slug, page);
  if (!data) return { title: "Page not found" };
  const path = `/category/${data.term.slug}${page > 1 ? `?page=${page}` : ""}`;
  return {
    title: `${data.term.name} News${page > 1 ? ` (page ${page})` : ""}`,
    description: data.term.description || `The latest ${data.term.name.toLowerCase()} news from ${siteConfig.name}.`,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title: `${data.term.name} | ${siteConfig.name}`,
      url: path,
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [data, latest] = await Promise.all([getCategoryArchive(slug, await pageOf(searchParams)), getLatest(8)]);
  if (!data) notFound();
  return <ArchiveView data={data} kind="category" basePath={`/category/${data.term.slug}`} latest={latest} />;
}
