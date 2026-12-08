"use client";

import Link from "next/link";
import { useActionState } from "react";
import { lostPasswordAction, type FormState } from "@/lib/auth/actions";
import { AuthNotice } from "./AuthNotice";
import { Spinner } from "./Spinner";
import { authInput, authLabel, primaryButton } from "./styles";

export function LostPasswordForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(lostPasswordAction, undefined);

  if (state?.message) {
    return (
      <>
        <AuthNotice type="success">{state.message}</AuthNotice>
        <Link href="/admin/login" className={primaryButton}>
          Back to log in
        </Link>
      </>
    );
  }

  return (
    <>
      {state?.error && <AuthNotice type="error">{state.error}</AuthNotice>}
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
        <button type="submit" className={primaryButton} disabled={pending}>
          {pending && <Spinner />}
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </>
  );
}
