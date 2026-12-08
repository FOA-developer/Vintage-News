import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add Page" };

export default async function PagesNewPage() {
  await requireUser("edit_pages");
  return <ComingSoon title="Add Page" phase={8} what="Create a static page." />;
}
