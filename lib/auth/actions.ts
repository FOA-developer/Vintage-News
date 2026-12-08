"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { hashPassword, verifyPassword, PASSWORD_MAX_BYTES, PASSWORD_MIN } from "@/lib/auth/password";
import { safeAdminRedirect } from "@/lib/auth/redirect";
import { hashToken } from "@/lib/auth/reset-token";
import { createSession, destroySession } from "@/lib/auth/session";
import { sendMail } from "@/lib/mail";
import { getClientIp, minutes, rateLimit } from "@/lib/rate-limit";
import { siteConfig } from "@/lib/site";
import { PasswordResetToken, User } from "@/models";

export type FormState = { error?: string; message?: string; email?: string } | undefined;

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

type Redirect = { redirectTo: string };

const DB_UNAVAILABLE =
  "We can't reach the database right now. Please check your internet connection and try again in a moment.";

/** Connection problems (Atlas unreachable, IP not allowed, timeouts) become a friendly form error. */
async function guardDb<T>(fn: () => Promise<T>, email?: string): Promise<T | FormState> {
  try {
    return await fn();
  } catch (err) {
    if (!(err instanceof Error) || !err.name.startsWith("Mongo")) throw err;
    console.error("Database unavailable:", err.message);
    return { error: DB_UNAVAILABLE, email };
  }
}

/** Run an action body; redirect (outside the try, so Next's redirect isn't swallowed) or return form state. */
async function runAction(fn: () => Promise<FormState | Redirect>, email?: string): Promise<FormState> {
  const result = await guardDb(fn, email);
  if (result && "redirectTo" in result) redirect(result.redirectTo);
  return result;
}

const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address."));

// ───────────────────────────────── Login ─────────────────────────────────

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "The password field is empty.").max(1000),
  remember: z.literal("on").optional(),
  redirect_to: z.string().max(2000).optional(),
});

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const typedEmail = String(formData.get("email") ?? "").slice(0, 200);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message, email: typedEmail };
  }
  const { email, password, remember, redirect_to } = parsed.data;

  return runAction(async () => {
    await dbConnect();
    const ip = await getClientIp();
    const [perIp, perAccount] = await Promise.all([
      rateLimit(`login:ip:${ip}`, 30, 15 * 60),
      rateLimit(`login:acct:${ip}:${email}`, 5, 15 * 60),
    ]);
    if (!perIp.ok || !perAccount.ok) {
      const wait = Math.max(perIp.ok ? 0 : perIp.retryAfterSeconds, perAccount.ok ? 0 : perAccount.retryAfterSeconds);
      return { error: `Too many login attempts. Please try again in ${minutes(wait)}.`, email };
    }

    const user = await User.findOne({ email }).select("+passwordHash role sessionVersion").lean();
    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid) {
      // Same message whether the email or the password is wrong (no account enumeration).
      return { error: "The email address or password you entered is incorrect.", email };
    }

    await createSession(
      { id: String(user._id), role: user.role, sessionVersion: user.sessionVersion ?? 0 },
      remember === "on",
    );
    return { redirectTo: safeAdminRedirect(redirect_to) };
  }, email);
}

// ───────────────────────────────── Logout ─────────────────────────────────

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login?loggedout=true");
}

// ──────────────────────────── Lost password ──────────────────────────────

export async function lostPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) {
    return { error: "Please enter a valid email address.", email: String(formData.get("email") ?? "").slice(0, 200) };
  }
  const email = parsed.data;

  return runAction(async () => {
    await dbConnect();
    const ip = await getClientIp();
    const [perIp, perEmail] = await Promise.all([
      rateLimit(`lostpw:ip:${ip}`, 10, 60 * 60),
      rateLimit(`lostpw:email:${email}`, 3, 60 * 60),
    ]);
    if (!perIp.ok || !perEmail.ok) {
      return { error: "Too many password reset requests. Please try again later.", email };
    }

    const user = await User.findOne({ email }).select("name email").lean();
    if (user) {
      // One active link per user: replace any older ones.
      await PasswordResetToken.deleteMany({ user: user._id });
      const token = crypto.randomBytes(32).toString("base64url");
      await PasswordResetToken.create({
        user: user._id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      });

      const link = `${siteConfig.url}/admin/reset-password?token=${token}`;
      try {
        await sendMail({
          to: user.email,
          subject: `[${siteConfig.name}] Password Reset`,
          text: [
            `Hi ${user.name},`,
            "",
            `Someone has requested a password reset for your account on ${siteConfig.name}.`,
            "If this was a mistake, ignore this email and nothing will happen.",
            "",
            "To reset your password, visit the following address (valid for 1 hour):",
            link,
          ].join("\n"),
        });
      } catch (err) {
        console.error("Password reset email failed:", err);
        return {
          error: "The email could not be sent. Please try again later or contact the site administrator.",
          email,
        };
      }
    }

    // Same response whether or not the account exists.
    return {
      message:
        "If an account exists for that email address, you will receive a link to reset your password. Check your email (and spam folder).",
    };
  }, email);
}

// ──────────────────────────── Reset password ─────────────────────────────

const resetSchema = z.object({
  token: z.string().min(10).max(200),
  password: z
    .string()
    .min(PASSWORD_MIN, `The password must be at least ${PASSWORD_MIN} characters.`)
    .refine(
      (p) => Buffer.byteLength(p, "utf8") <= PASSWORD_MAX_BYTES,
      "The password is too long (72 characters maximum).",
    ),
});

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { token, password } = parsed.data;

  return runAction(async () => {
    await dbConnect();
    const ip = await getClientIp();
    const limit = await rateLimit(`resetpw:ip:${ip}`, 10, 60 * 60);
    if (!limit.ok) return { error: "Too many attempts. Please try again later." };

    // Consume the token atomically so it can only ever be used once.
    const record = await PasswordResetToken.findOneAndDelete({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    }).lean();
    if (!record) {
      return { error: "Your password reset link appears to be invalid or has expired. Please request a new link." };
    }

    // New hash + bump sessionVersion: every existing session (any device) is logged out.
    await User.updateOne(
      { _id: record.user },
      { $set: { passwordHash: await hashPassword(password) }, $inc: { sessionVersion: 1 } },
    );
    await PasswordResetToken.deleteMany({ user: record.user });

    return { redirectTo: "/admin/login?password=reset" };
  });
}
