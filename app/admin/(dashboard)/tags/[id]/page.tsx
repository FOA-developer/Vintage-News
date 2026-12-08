import type { Metadata } from "next";
import { TermEditPage } from "@/components/admin/terms/term-pages";

export const metadata: Metadata = { title: "Edit Tag" };

export default function EditTagPage({ params }: { params: Promise<{ id: string }> }) {
  return <TermEditPage kind="tag" params={params} />;
}
