"use client";

import { useActionState, useState } from "react";
import { resetPasswordAction, type FormState } from "@/lib/auth/actions";
import { AuthNotice } from "./AuthNotice";
import { PasswordInput } from "./PasswordInput";
import { Spinner } from "./Spinner";
import { authLabel, primaryButton, textLink } from "./styles";

const CHARSET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*()-_=+";

function generatePassword(length = 20): string {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => CHARSET[b % CHARSET.length]).join("");
}

type Strength = { label: string; level: 0 | 1 | 2 | 3; bar: string; text: string };

/** Simple strength estimate from length + character variety. */
function strength(pw: string): Strength {
  if (pw.length < 8) return { label: "Too short", level: 0, bar: "bg-red-500", text: "text-red-700" };
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const score = (pw.length >= 12 ? 1 : 0) + (pw.length >= 16 ? 1 : 0) + variety;
  if (score >= 5) return { label: "Strong", level: 3, bar: "bg-brand-green", text: "text-brand-green" };
  if (score >= 3) return { label: "Medium", level: 2, bar: "bg-amber-500", text: "text-amber-700" };
  return { label: "Weak", level: 1, bar: "bg-orange-500", text: "text-orange-700" };
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(resetPasswordAction, undefined);
  const [password, setPassword] = useState(() => generatePassword());
  const [confirmWeak, setConfirmWeak] = useState(false);
  const s = strength(password);
  const blocked = s.level === 0 || (s.level === 1 && !confirmWeak);

  return (
    <>
      {state?.error && <AuthNotice type="error">{state.error}</AuthNotice>}
      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="token" value={token} />
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="pass1" className={`${authLabel} mb-0`}>
              New password
            </label>
            <button
              type="button"
              onClick={() => {
                setPassword(generatePassword());
                setConfirmWeak(false);
              }}
              className={`${textLink} -my-2 inline-flex min-h-9 items-center gap-1.5 text-sm`}
            >
              <svg
                className="size-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
              </svg>
              Generate
            </button>
          </div>
          <PasswordInput
            id="pass1"
            name="password"
            autoComplete="new-password"
            defaultVisible
            value={password}
            onChange={(v) => {
              setPassword(v);
              setConfirmWeak(false);
            }}
            required
          />
          <div className="mt-2.5 flex items-center gap-3" aria-live="polite">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${i < Math.max(s.level, 1) ? s.bar : "bg-zinc-200"}`}
                />
              ))}
            </div>
            <span className={`w-16 text-right text-xs font-semibold ${s.text}`}>{s.label}</span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Use at least 12 characters with a mix of letters, numbers and symbols.
          </p>
        </div>

        {s.level === 1 && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900">
            <input
              type="checkbox"
              checked={confirmWeak}
              onChange={(e) => setConfirmWeak(e.target.checked)}
              className="mt-0.5 size-[18px] accent-brand-green"
            />
            Confirm use of weak password
          </label>
        )}

        <button type="submit" className={primaryButton} disabled={pending || blocked}>
          {pending && <Spinner />}
          {pending ? "Saving…" : "Save Password"}
        </button>
      </form>
    </>
  );
}
