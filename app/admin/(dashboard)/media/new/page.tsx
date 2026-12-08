import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Upload New Media" };

export default async function MediaNewPage() {
  await requireUser("upload_files");
  return <ComingSoon title="Upload New Media" phase={8} what="Upload images from your phone or computer." />;
}
