import "server-only";
import { revalidatePublicContent } from "@/lib/public/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { plainText } from "@/lib/sanitize";
import { slugify } from "@/lib/slugify";
import { Category, Tag, type PostStatus } from "@/models";

// ───────────────────────────── helpers ─────────────────────────────

export const objectId = z.string().refine((v) => Types.ObjectId.isValid(v), "Invalid id");
export const isoDate = z.iso.datetime({ offset: true }).nullable();

const cloudName = () => process.env.CLOUDINARY_CLOUD_NAME ?? "";
export const featuredImageSchema = z
  .object({
    url: z.url().max(1000),
    publicId: z.string().max(300),
    alt: z.string().max(300),
  })
  .refine(
    (img) => img.url.startsWith(`https://res.cloudinary.com/${cloudName()}/`),
    "Images must come from the media library.",
  )
  .nullable();

export const fail = (error: string) => ({ ok: false as const, error });

/** Refresh cached public pages after content changes. */
export function revalidatePublic() {
  revalidatePublicContent();
}

/** Find tags by name (case-insensitive slug match) or create them. */
export async function resolveTags(names: string[]): Promise<Types.ObjectId[]> {
  const cleaned = [
    ...new Map(
      names
        .map((n) => plainText(n).slice(0, 60))
        .filter(Boolean)
        .map((n) => [slugify(n), n]),
    ).entries(),
  ]
    .filter(([slug]) => slug)
    .slice(0, 40);
  const ids: Types.ObjectId[] = [];
  for (const [slug, name] of cleaned) {
    const tag = await Tag.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name, slug, description: "" } },
      { upsert: true, returnDocument: "after" },
    ).lean();
    if (tag) ids.push(tag._id);
  }
  return ids;
}

export async function validCategoryIds(ids: string[]): Promise<Types.ObjectId[]> {
  const unique = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id)).slice(0, 50);
  const found = await Category.find({ _id: { $in: unique } })
    .select("_id")
    .lean();
  return found.map((c) => c._id);
}

export type LoadedPost = {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  status: PostStatus;
  statusBeforeTrash?: PostStatus | null;
};
export const ref = (p: LoadedPost) => ({ author: String(p.author), status: p.status });
