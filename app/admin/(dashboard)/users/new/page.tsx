import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { AddUserForm } from "@/components/admin/users/UserForms";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add User" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Enter the person’s name and email, choose their role, then tap <strong>Add New User</strong>. A strong
          password is generated for you.
        </p>
        <p>
          Leave <strong>Send the new user an email</strong> ticked and they get a link to choose their own password. If
          email isn’t working, untick it, copy the password and give it to them yourself.
        </p>
      </>
    ),
  },
];

export default async function NewUserPage() {
  await requireUser("manage_users");
  return (
    <AdminPage title="Add User" help={help} helpSidebar={<HelpSidebar />}>
      <AddUserForm />
    </AdminPage>
  );
}
