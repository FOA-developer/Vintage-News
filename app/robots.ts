import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getSettings } from "@/lib/settings/get";
import { siteConfig } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const { seo } = await getSettings();
  // SEO → "Discourage search engines": ask every crawler to stay away.
  if (seo.discourageSearch) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/search"] }],
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
  };
}
