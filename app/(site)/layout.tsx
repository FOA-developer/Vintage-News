import { connection } from "next/server";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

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
