import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthHeader } from "@/components/admin/auth/AuthHeader";
import { AuthNotice } from "@/components/admin/auth/AuthNotice";
import { LoginForm } from "@/components/admin/auth/LoginForm";
import { safeAdminRedirect } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Log In" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const redirectTo = typeof params.redirect_to === "string" ? safeAdminRedirect(params.redirect_to) : undefined;

  // Already logged in (checked against the database)? Go straight to the admin.
  if (await getCurrentUser()) redirect(redirectTo ?? "/admin");

  return (
    <>
      <AuthHeader title="Welcome back" subtitle="Log in to manage your newsroom." />
      {params.loggedout === "true" && <AuthNotice type="success">You are now logged out.</AuthNotice>}
      {params.password === "reset" && (
        <AuthNotice type="success">Your password has been reset. Please log in with your new password.</AuthNotice>
      )}
      <LoginForm redirectTo={redirectTo} />
    </>
  );
}
