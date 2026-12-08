import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  await requireUser("edit_pages");
  return <ComingSoon title="Pages" phase={8} what="Static pages such as About Us, Contact and Advertise." />;
}
