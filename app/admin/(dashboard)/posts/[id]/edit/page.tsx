import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { EditorScreenOptions, NewPostLink, PostEditor } from "@/components/admin/posts/editor/PostEditor";
import { editorHelp } from "@/components/admin/posts/editor-help";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getCategoryOptions, getMostUsedTags, getPostForEdit } from "@/lib/posts/queries";

export const metadata: Metadata = { title: "Edit Post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("edit_posts");
  const post = await getPostForEdit(user, id);
  if (post === "forbidden") redirect("/admin/not-allowed");
  if (!post) notFound();
  if (post.status === "trash") redirect(`/admin/posts?post_status=trash`);

  const [categories, mostUsedTags] = await Promise.all([getCategoryOptions(), getMostUsedTags()]);
  return (
    <AdminPage
      title="Edit Post"
      actions={<NewPostLink />}
      screenOptions={<EditorScreenOptions />}
      help={editorHelp}
      helpSidebar={<HelpSidebar />}
    >
      <PostEditor
        key={post.id}
        post={post}
        categories={categories}
        mostUsedTags={mostUsedTags}
        canPublish={can(user.role, "publish_posts")}
        canManageCategories={can(user.role, "manage_categories")}
        canUpload={can(user.role, "upload_files")}
        canDelete={can(user.role, "delete_posts") /* the server re-checks ownership */}
        authorName={post.authorName}
      />
    </AdminPage>
  );
}
