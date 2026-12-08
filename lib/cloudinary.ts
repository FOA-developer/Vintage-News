import "server-only";
import crypto from "node:crypto";

export const UPLOAD_FOLDER = "vnn/uploads";

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/** Cloudinary signature: SHA-1 of the sorted "key=value&..." string + API secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(toSign + apiSecret)
    .digest("hex");
}

/** Cloudinary's API address. Overridable only so automated tests never call the real service. */
const apiBase = () => process.env.CLOUDINARY_API_URL || "https://api.cloudinary.com";

/**
 * Permanently delete an image from Cloudinary (signed, server-side).
 * Returns true when it's gone (including "already gone").
 */
export async function destroyImage(publicId: string): Promise<boolean> {
  const cfg = cloudinaryConfig();
  if (!cfg) return false;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { invalidate: "true", public_id: publicId, timestamp };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: cfg.apiKey,
    signature: signParams(params, cfg.apiSecret),
  });
  try {
    const res = await fetch(`${apiBase()}/v1_1/${cfg.cloudName}/image/destroy`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as { result?: string };
    return json.result === "ok" || json.result === "not found";
  } catch (err) {
    console.error("Cloudinary delete failed:", err);
    return false;
  }
}
