import "server-only";
import bcrypt from "bcryptjs";

const ROUNDS = 12;

export const PASSWORD_MIN = 8;
/** bcrypt only uses the first 72 bytes of a password; reject anything longer. */
export const PASSWORD_MAX_BYTES = 72;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

let dummyHash: Promise<string> | null = null;

/**
 * Compare a password with a stored hash. When there is no user (hash undefined) we still
 * run a comparison, so the response time doesn't reveal whether the email exists.
 */
export async function verifyPassword(plain: string, hash: string | undefined): Promise<boolean> {
  if (!hash) {
    dummyHash ??= bcrypt.hash("dummy-password-for-timing", ROUNDS);
    await bcrypt.compare(plain, await dummyHash);
    return false;
  }
  return bcrypt.compare(plain, hash);
}
