import type { Metadata } from "next";
import { TermsListPage } from "@/components/admin/terms/term-pages";

export const metadata: Metadata = { title: "Tags" };

export default function TagsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <TermsListPage kind="tag" searchParams={searchParams} />;
}
