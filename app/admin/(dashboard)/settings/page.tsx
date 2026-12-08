import type { Metadata } from "next";
import { ComingSoon } from "@/components/admin/ComingSoon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireUser("manage_options");
  return <ComingSoon title="Settings" phase={8} what="Site title, tagline, contact details and social links." />;
}
