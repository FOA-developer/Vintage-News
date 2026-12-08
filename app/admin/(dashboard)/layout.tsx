import { cookies } from "next/headers";
import { AdminShell } from "@/components/admin/shell/AdminShell";
import { MENU_FOLD_COOKIE } from "@/lib/admin/menu";
import { requireUser } from "@/lib/auth/session";

/** Every admin screen except login/password pages lives in this group and requires a session. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const folded = (await cookies()).get(MENU_FOLD_COOKIE)?.value === "1";

  return (
    <AdminShell user={user} initialFolded={folded}>
      {children}
    </AdminShell>
  );
}
