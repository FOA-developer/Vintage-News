import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Comments" };

export default async function CommentsPage() {
  await requireUser("moderate_comments");
  return <ComingSoon title="Comments" phase={8} what="Comment moderation will be built in a later phase." />;
}
