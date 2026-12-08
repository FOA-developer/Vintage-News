import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "SEO" };

export default async function SeoPage() {
  await requireUser("manage_options");
  return <ComingSoon title="SEO" phase={8} what="Site-wide search engine and social sharing settings." />;
}
