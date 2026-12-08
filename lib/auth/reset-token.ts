import "server-only";
import crypto from "node:crypto";
import { dbConnect } from "@/lib/db";
import { PasswordResetToken } from "@/models";

export const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** True if the token is a valid, unexpired reset token (used to decide which screen to show). */
export async function isResetTokenValid(token: string): Promise<boolean> {
  if (!token || token.length > 200) return false;
  await dbConnect();
  return Boolean(await PasswordResetToken.exists({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }));
}
