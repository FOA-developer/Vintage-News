import type { Metadata } from "next";
import { TermEditPage } from "@/components/admin/terms/term-pages";

export const metadata: Metadata = { title: "Edit Category" };

export default function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  return <TermEditPage kind="category" params={params} />;
}
