import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostPreview } from "@/components/admin/posts/PostPreview";
import { requireUser } from "@/lib/auth/session";
import { getCategoryOptions, getPostForEdit } from "@/lib/posts/queries";

export const metadata: Metadata = { title: "Preview" };

/** Full-page preview of a post (shows unsaved editor changes when opened from the editor). */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("edit_posts");
  const post = await getPostForEdit(user, id);
  if (post === "forbidden") redirect("/admin/not-allowed");
  if (!post) notFound();
  const categories = await getCategoryOptions();
  return <PostPreview post={post} categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))} />;
}
