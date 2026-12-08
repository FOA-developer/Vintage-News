import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { PageEditor } from "@/components/admin/pages/PageEditor";
import { pageEditorHelp } from "@/components/admin/pages/page-help";
import { btnSecondary } from "@/components/admin/ui/styles";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getPageForEdit } from "@/lib/pages/queries";

export const metadata: Metadata = { title: "Edit Page" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("edit_pages");
  const { id } = await params;
  const page = await getPageForEdit(id);
  if (!page || page.status === "trash") notFound();
  return (
    <AdminPage
      title="Edit Page"
      actions={
        <Link href="/admin/pages/new" className={btnSecondary}>
          Add Page
        </Link>
      }
      help={pageEditorHelp}
      helpSidebar={<HelpSidebar />}
    >
      <PageEditor key={page.id} page={page} canUpload={can(user.role, "upload_files")} />
    </AdminPage>
  );
}
