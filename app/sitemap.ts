import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSitemapEntries } from "@/lib/public/queries";
import { siteConfig } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // built on request (needs the database), cached like the rest of the site
  const { posts, categories, tags, pages } = await getSitemapEntries();
  const url = (path: string) => new URL(path, siteConfig.url).toString();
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
    ...tags.map((t) => ({
      url: url(`/tag/${t.slug}`),
      lastModified: t.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.3,
    })),
  ];
}
