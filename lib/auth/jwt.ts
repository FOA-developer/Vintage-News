/**
 * Session token signing/verification. No database access and no "server-only" import,
 * so proxy.ts can use it for a fast, optimistic check.
 */
import { SignJWT, jwtVerify } from "jose";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";

export const SESSION_COOKIE = "vnn_session";

export type SessionPayload = {
  sub: string; // user id
  role: UserRole;
  v: number; // user's sessionVersion when the session was created
  remember: boolean;
};

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set (at least 32 characters). See .env.example.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload, maxAgeSeconds: number): Promise<string> {
  return new SignJWT({ role: payload.role, v: payload.v, remember: payload.remember })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (
      typeof payload.sub !== "string" ||
      !USER_ROLES.includes(payload.role as UserRole) ||
      typeof payload.v !== "number"
    ) {
      return null;
    }
    return { sub: payload.sub, role: payload.role as UserRole, v: payload.v, remember: payload.remember === true };
  } catch {
    return null; // bad signature, expired, malformed
  }
}
