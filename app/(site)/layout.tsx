import type { Metadata } from "next";
import { connection } from "next/server";
import { getSettings } from "@/lib/settings/get";
import { siteConfig } from "@/lib/site";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

/** Site-wide tags from Settings and SEO: description, search engine verification, "discourage search engines". */
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { general, seo } = await getSettings();
  const other: Record<string, string> = {};
  if (seo.bingVerification) other["msvalidate.01"] = seo.bingVerification;
  return {
    title: { default: `${siteConfig.name} | ${general.tagline}`, template: `%s | ${siteConfig.name}` },
    description: general.description,
    verification: { google: seo.googleVerification || undefined, other },
    robots: seo.discourageSearch ? { index: false, follow: false } : undefined,
  };
}

/**
 * Public site shell. Pages render on each request (so "2 hours ago" and scheduled posts are always
 * right), while their database reads are cached; see lib/public/queries.ts.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
