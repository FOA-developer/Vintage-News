import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { btnPrimary, card } from "@/components/admin/ui/styles";

export const metadata: Metadata = { title: "Not Allowed" };

export default function NotAllowedPage() {
  return (
    <div className={`${card} mx-auto mt-6 flex max-w-lg flex-col items-center px-6 py-12 text-center`}>
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <ShieldAlert className="size-6" />
      </span>
      <p className="text-[15px]">Sorry, you are not allowed to access this page.</p>
      <Link href="/admin" className={`${btnPrimary} mt-6`}>
        Go to the Dashboard
      </Link>
    </div>
  );
}
