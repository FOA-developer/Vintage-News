import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Media Library" };

export default async function MediaPage() {
  await requireUser("upload_files");
  return <ComingSoon title="Media Library" phase={8} what="Browse, upload and edit images." />;
}
