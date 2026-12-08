import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeader } from "@/components/admin/auth/AuthHeader";
import { LostPasswordForm } from "@/components/admin/auth/LostPasswordForm";
import { textLink } from "@/components/admin/auth/styles";

export const metadata: Metadata = { title: "Forgot Password" };

export default function LostPasswordPage() {
  return (
    <>
      <AuthHeader
        title="Forgot your password?"
        subtitle="Enter the email address for your account and we'll send you a link to reset it."
      />
      <LostPasswordForm />
      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/admin/login" className={textLink}>
          Log in
        </Link>
      </p>
    </>
  );
}
