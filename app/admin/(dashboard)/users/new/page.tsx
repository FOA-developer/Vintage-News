import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add User" };

export default async function UsersNewPage() {
  await requireUser("manage_users");
  return <ComingSoon title="Add User" phase={8} what="Create a new user account." />;
}
