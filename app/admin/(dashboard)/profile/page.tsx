import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { ProfileForm } from "@/components/admin/users/UserForms";
import { requireUser } from "@/lib/auth/session";
import { getUserForEdit } from "@/lib/users/queries";

export const metadata: Metadata = { title: "Profile" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>Update your name (it’s your byline), your email address and your profile picture.</p>
        <p>
          To change your password, enter your current one and a new one. You stay logged in on this device; any other
          devices are logged out.
        </p>
      </>
    ),
  },
];

export default async function ProfilePage() {
  const me = await requireUser();
  const user = await getUserForEdit(me.id);
  if (!user) redirect("/admin/login");
  return (
    <AdminPage title="Profile" help={help} helpSidebar={<HelpSidebar />}>
      <ProfileForm user={user} />
    </AdminPage>
  );
}
