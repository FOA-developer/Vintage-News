import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  await requireUser("view_admin");
  return <ComingSoon title="Profile" phase={8} what="Edit your name, email, password and photo." />;
}
