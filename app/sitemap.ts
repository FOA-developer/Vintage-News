import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { DEFAULT_PAGE_SLUGS } from "@/lib/public/default-pages";
import { getSitemapEntries } from "@/lib/public/queries";
import { getSettings } from "@/lib/settings/get";
import { siteConfig } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // built on request (needs the database), cached like the rest of the site
  const [{ posts, categories, tags, pages }, { seo }] = await Promise.all([getSitemapEntries(), getSettings()]);
  const url = (path: string) => new URL(path, siteConfig.url).toString();
  const builtIn = DEFAULT_PAGE_SLUGS.filter((slug) => !pages.some((p) => p.slug === slug)).map((slug) => ({
    url: url(`/${slug}`),
    changeFrequency: "monthly" as const,
    priority: 0.4,
  }));
  return [
    { url: url("/"), changeFrequency: "hourly", priority: 1 },
    ...posts.map((p) => ({
      url: url(`/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...categories.map((c) => ({
      url: url(`/category/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "hourly" as const,
      priority: 0.6,
    })),
    ...pages.map((p) => ({
      url: url(`/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...builtIn,
    ...(seo.noindexTags ? [] : tags).map((t) => ({
      url: url(`/tag/${t.slug}`),
      lastModified: t.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.3,
    })),
  ];
}
