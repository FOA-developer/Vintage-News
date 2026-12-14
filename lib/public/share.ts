import { cldUrl } from "@/lib/cloudinary-url";
import { siteConfig } from "@/lib/site";

/**
 * Link-preview ("share card") helpers for Open Graph / Twitter tags. WhatsApp, Facebook, X, Telegram
 * and LinkedIn all read these. They need absolute URLs, and a 1200x630 JPEG works on every one of them.
 */

/** Built-in fallback card (logo on brand colours). Rebuild with scripts/make-share-image.ts. */
export const DEFAULT_SHARE_IMAGE = "/brand/share-default.jpg";

const CARD = "w_1200,h_630,c_fill,g_auto,f_jpg,q_auto";

/** Absolute URL on this site, e.g. "/my-post" → "https://example.com/my-post". */
export function absoluteUrl(path: string): string {
  return new URL(path, siteConfig.url.replace(/\/$/, "") + "/").toString();
}

export type ShareImage = {
  url: string;
  secureUrl?: string;
  type?: string;
  width?: number;
  height?: number;
  alt: string;
};

/**
 * The image for a share card: the article's own picture, else the share image chosen in Admin > SEO,
 * else the built-in default card. Cloudinary images are cropped to a 1200x630 JPEG.
 */
export function shareImage(opts: { image?: string | null; settingsImage?: string | null; alt: string }): ShareImage {
  const source = opts.image || opts.settingsImage;
  const url = source ? cldUrl(source, CARD) : absoluteUrl(DEFAULT_SHARE_IMAGE);
  // An image from outside Cloudinary isn't resized, so its size and type are unknown: leave them out.
  const known = !source || url !== source;
  return {
    url,
    ...(url.startsWith("https://") ? { secureUrl: url } : {}),
    ...(known ? { type: "image/jpeg", width: 1200, height: 630 } : {}),
    alt: opts.alt,
  };
}

/** Share-card text: one clean line, cut at a word boundary so previews don't end mid-word. */
export function cardText(text: string, max = 200): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max).replace(/\s+\S*$/, "") + "…";
}
