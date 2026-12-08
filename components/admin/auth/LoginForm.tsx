"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type FormState } from "@/lib/auth/actions";
import { AuthNotice } from "./AuthNotice";
import { PasswordInput } from "./PasswordInput";
import { Spinner } from "./Spinner";
import { authInput, authLabel, primaryButton, textLink } from "./styles";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(loginAction, undefined);

  return (
    <>
      {state?.error && (
        <AuthNotice type="error">
          {state.error}{" "}
          <Link href="/admin/lost-password" className="font-medium underline underline-offset-2">
            Forgot your password?
          </Link>
        </AuthNotice>
      )}
      <form action={formAction} className="space-y-5" noValidate>
        <div>
          <label htmlFor="user_login" className={authLabel}>
            Email address
          </label>
          <input
            id="user_login"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="you@example.com"
            required
            defaultValue={state?.email}
            key={state?.email}
            className={authInput}
          />
        </div>

        <div>
          <label htmlFor="user_pass" className={authLabel}>
            Password
          </label>
          <PasswordInput id="user_pass" name="password" autoComplete="current-password" required />
        </div>

        {redirectTo && <input type="hidden" name="redirect_to" value={redirectTo} />}

        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-ink select-none">
            <input type="checkbox" name="remember" className="size-[18px] rounded accent-brand-green" />
            Remember me
          </label>
          <Link href="/admin/lost-password" className={`${textLink} inline-flex min-h-11 items-center`}>
            Forgot password?
          </Link>
        </div>

        <button type="submit" className={primaryButton} disabled={pending}>
          {pending && <Spinner />}
          {pending ? "Logging in…" : "Log In"}
        </button>
      </form>
    </>
  );
}
