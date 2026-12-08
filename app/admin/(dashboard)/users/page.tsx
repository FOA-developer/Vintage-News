import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requireUser("manage_users");
  return <ComingSoon title="Users" phase={8} what="List users, add users, change roles and reset passwords." />;
}
