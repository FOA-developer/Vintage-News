import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: `Dashboard ‹ ${siteConfig.name}`, template: `%s ‹ ${siteConfig.name}` },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-admin-bg font-sans text-sm text-ink">{children}</div>;
}
