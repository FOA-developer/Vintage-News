import "server-only";
import type { Types } from "mongoose";
import { slugify } from "@/lib/slugify";
import { Page, Post } from "@/models";

/** A slug that isn't used by another document: "my-title", then "my-title-2", "my-title-3", ... */
/** Any model with a unique `slug` field (method syntax keeps this compatible with each Mongoose model type). */
type SlugModel = { exists(filter: Record<string, unknown>): PromiseLike<unknown> };

export async function uniqueSlug(
  model: SlugModel,
  wanted: string,
  excludeId?: string | Types.ObjectId,
  fallback = "untitled",
): Promise<string> {
  const base = slugify(wanted) || fallback;
  for (let i = 1; i < 200; i++) {
    const candidate = i === 1 ? base : `${base.slice(0, 190)}-${i}`;
    const clash = await model.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });
    if (!clash) return candidate;
  }
  return `${base.slice(0, 180)}-${Date.now()}`;
}

/** Addresses used by the site itself; posts and pages can't take them. */
const RESERVED = new Set(["admin", "api", "category", "tag", "search", "sitemap", "robots", "feed", "page", "_next", "brand"]);

/**
 * Posts and pages share the short address space (/{slug}), so a slug must be free in both,
 * and not one of the site's own addresses.
 */
export async function uniquePublicSlug(
  wanted: string,
  exclude: { post?: string | Types.ObjectId; page?: string | Types.ObjectId },
  fallback = "untitled",
): Promise<string> {
  let base = slugify(wanted) || fallback;
  if (RESERVED.has(base)) base = `${base}-1`;
  for (let i = 1; i < 200; i++) {
    const candidate = i === 1 ? base : `${base.slice(0, 190)}-${i}`;
    const [post, page] = await Promise.all([
      Post.exists({ slug: candidate, ...(exclude.post ? { _id: { $ne: exclude.post } } : {}) }),
      Page.exists({ slug: candidate, ...(exclude.page ? { _id: { $ne: exclude.page } } : {}) }),
    ]);
    if (!post && !page) return candidate;
  }
  return `${base.slice(0, 180)}-${Date.now()}`;
}
