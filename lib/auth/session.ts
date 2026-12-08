import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { SESSION_COOKIE, signSession, verifySession } from "@/lib/auth/jwt";
import { can, type Capability, type UserRole } from "@/lib/auth/roles";
import { User } from "@/models";

const DAY = 60 * 60 * 24;
/** Same as WordPress: 14 days with "Remember Me", otherwise 2 days and a browser-session cookie. */
const REMEMBER_MAX_AGE = 14 * DAY;
const DEFAULT_MAX_AGE = 2 * DAY;

/** The logged-in user as the app sees it. Never includes the password hash. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
};

export async function createSession(
  user: { id: string; role: UserRole; sessionVersion: number },
  remember: boolean,
) {
  const maxAge = remember ? REMEMBER_MAX_AGE : DEFAULT_MAX_AGE;
  const token = await signSession({ sub: user.id, role: user.role, v: user.sessionVersion, remember }, maxAge);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Without "Remember Me" the cookie ends when the browser closes (the token itself still expires in 2 days).
    ...(remember ? { maxAge } : {}),
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/**
 * The current user, checked against the database (so deleted users, role changes and
 * password resets take effect at once). Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const payload = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!payload || !Types.ObjectId.isValid(payload.sub)) return null;

  await dbConnect();
  const user = await User.findById(payload.sub).select("name email role avatarUrl sessionVersion").lean();
  if (!user || (user.sessionVersion ?? 0) !== payload.v) return null;

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl ?? "",
  };
});

/**
 * For admin pages, layouts and server actions. Redirects to login when not signed in,
 * and to the "not allowed" screen when the role lacks the capability.
 */
export async function requireUser(capability: Capability = "view_admin"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, capability)) redirect("/admin/not-allowed");
  return user;
}

/**
 * For admin API route handlers:
 *   const auth = await requireApiUser("edit_posts");
 *   if (!auth.ok) return auth.response;
 */
export async function requireApiUser(
  capability: Capability = "view_admin",
): Promise<{ ok: true; user: SessionUser } | { ok: false; response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (!can(user.role, capability)) {
    return { ok: false, response: NextResponse.json({ error: "Not allowed" }, { status: 403 }) };
  }
  return { ok: true, user };
}
