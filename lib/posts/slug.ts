import "server-only";
import type { Types } from "mongoose";
import { slugify } from "@/lib/slugify";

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
