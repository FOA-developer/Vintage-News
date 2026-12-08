import type { Metadata } from "next";
import { TermsListPage } from "@/components/admin/terms/term-pages";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <TermsListPage kind="category" searchParams={searchParams} />;
}
