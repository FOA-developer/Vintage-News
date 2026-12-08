import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeader } from "@/components/admin/auth/AuthHeader";
import { AuthNotice } from "@/components/admin/auth/AuthNotice";
import { ResetPasswordForm } from "@/components/admin/auth/ResetPasswordForm";
import { primaryButton, textLink } from "@/components/admin/auth/styles";
import { isResetTokenValid } from "@/lib/auth/reset-token";

export const metadata: Metadata = { title: "Reset Password", referrer: "no-referrer" };

type Props = { searchParams: Promise<{ token?: string | string[] }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && (await isResetTokenValid(token));

  if (!valid) {
    return (
      <>
        <AuthHeader title="Link expired" />
        <AuthNotice type="error">
          Your password reset link appears to be invalid or has expired. Reset links work once and last 1 hour.
        </AuthNotice>
        <Link href="/admin/lost-password" className={primaryButton}>
          Request a new link
        </Link>
        <p className="mt-6 text-center text-sm">
          <Link href="/admin/login" className={textLink}>
            Back to log in
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <AuthHeader title="Set a new password" subtitle="We've generated a strong one for you, or type your own." />
      <ResetPasswordForm token={token} />
    </>
  );
}
