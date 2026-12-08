import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { EditorScreenOptions, PostEditor } from "@/components/admin/posts/editor/PostEditor";
import { editorHelp } from "@/components/admin/posts/editor-help";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getCategoryOptions, getMostUsedTags } from "@/lib/posts/queries";

export const metadata: Metadata = { title: "Add Post" };

export default async function NewPostPage() {
  const user = await requireUser("edit_posts");
  const [categories, mostUsedTags] = await Promise.all([getCategoryOptions(), getMostUsedTags()]);
  return (
    <AdminPage title="Add Post" screenOptions={<EditorScreenOptions />} help={editorHelp} helpSidebar={<HelpSidebar />}>
      <PostEditor
        post={null}
        categories={categories}
        mostUsedTags={mostUsedTags}
        canPublish={can(user.role, "publish_posts")}
        canManageCategories={can(user.role, "manage_categories")}
        canUpload={can(user.role, "upload_files")}
        canDelete={can(user.role, "delete_posts")}
        authorName={user.name}
      />
    </AdminPage>
  );
}
