import "server-only";
import crypto from "node:crypto";
import type { Types } from "mongoose";
import { hashToken } from "@/lib/auth/reset-token";
import { siteConfig } from "@/lib/site";
import { PasswordResetToken } from "@/models";

/**
 * A one-time "set your password" link for a user (replaces any older link).
 * Used by "Lost your password?", by admins sending a reset email, and for new-user emails.
 */
export async function createResetLink(userId: string | Types.ObjectId, ttlMs: number): Promise<string> {
  await PasswordResetToken.deleteMany({ user: userId });
  const token = crypto.randomBytes(32).toString("base64url");
  await PasswordResetToken.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ttlMs),
  });
  return `${siteConfig.url}/admin/reset-password?token=${token}`;
}
