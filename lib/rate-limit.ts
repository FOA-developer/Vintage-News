import "server-only";
import { headers } from "next/headers";
import { RateLimit } from "@/models";

/**
 * Fixed-window rate limiter backed by MongoDB, so limits hold across server instances.
 * Returns ok=false once more than `limit` hits happen in the current window.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ ok: boolean; retryAfterSeconds: number }> {
  const windowMs = windowSeconds * 1000;
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = new Date(windowStart + windowMs);
  const id = `${key}:${windowStart}`;

  const update = () =>
    RateLimit.findOneAndUpdate(
      { key: id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" },
    ).lean();

  let doc;
  try {
    doc = await update();
  } catch (err) {
    // Two requests upserting the same new key at once: one gets a duplicate-key error. Retry once.
    if ((err as { code?: number }).code !== 11000) throw err;
    doc = await update();
  }

  return {
    ok: (doc?.count ?? 0) <= limit,
    retryAfterSeconds: Math.ceil((expiresAt.getTime() - now) / 1000),
  };
}

/** Best-effort client IP (first X-Forwarded-For entry when behind a proxy/CDN). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

export function minutes(seconds: number): string {
  const m = Math.max(1, Math.ceil(seconds / 60));
  return `${m} minute${m === 1 ? "" : "s"}`;
}
