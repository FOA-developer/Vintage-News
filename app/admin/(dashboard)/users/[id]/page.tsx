import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { EditUserForm } from "@/components/admin/users/UserForms";
import { btnSecondary } from "@/components/admin/ui/styles";
import { requireUser } from "@/lib/auth/session";
import { getUserForEdit } from "@/lib/users/queries";

export const metadata: Metadata = { title: "Edit User" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Change this person’s name, email, role or profile picture, then tap <strong>Update User</strong>.
        </p>
        <p>
          Under <strong>Account management</strong> you can set a new password for them (they are logged out everywhere)
          or email them a reset link.
        </p>
      </>
    ),
  },
];

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("manage_users");
  const { id } = await params;
  if (id === me.id) redirect("/admin/profile");
  const user = await getUserForEdit(id);
  if (!user) notFound();
  return (
    <AdminPage
      title={`Edit User: ${user.name}`}
      actions={
        <Link href="/admin/users/new" className={btnSecondary}>
          Add User
        </Link>
      }
      help={help}
      helpSidebar={<HelpSidebar />}
    >
      <EditUserForm key={user.id} user={user} isSelf={false} />
    </AdminPage>
  );
}
