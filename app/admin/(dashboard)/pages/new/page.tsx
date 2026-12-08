import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { PageEditor } from "@/components/admin/pages/PageEditor";
import { pageEditorHelp } from "@/components/admin/pages/page-help";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add Page" };

export default async function NewPage() {
  const user = await requireUser("edit_pages");
  return (
    <AdminPage title="Add Page" help={pageEditorHelp} helpSidebar={<HelpSidebar />}>
      <PageEditor
        page={{
          id: null,
          title: "",
          slug: "",
          content: "",
          status: "draft",
          seo: { metaTitle: "", metaDescription: "" },
          updatedAt: null,
        }}
        canUpload={can(user.role, "upload_files")}
      />
    </AdminPage>
  );
}
