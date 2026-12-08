"use server";

import { revalidatePublicContent } from "@/lib/public/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { uniqueSlug } from "@/lib/posts/slug";
import type { ActionResult } from "@/lib/posts/types";
import { plainText } from "@/lib/sanitize";
import { slugify } from "@/lib/slugify";
import { Category, Post, Tag } from "@/models";
import type { TermKind } from "./types";

const fail = (error: string) => ({ ok: false as const, error });
const kindSchema = z.enum(["category", "tag"]);
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const saveSchema = z.object({
  kind: kindSchema,
  id: z.string().optional(),
  name: z.string().trim().min(1, "A name is required.").max(120, "The name is too long (120 characters max)."),
  slug: z.string().max(200),
  parent: z.string().nullable(),
  description: z.string().max(2000),
});
export type SaveTermInput = z.infer<typeof saveSchema>;

/** Is `candidate` the category itself or one of its descendants? */
async function isSelfOrDescendant(categoryId: string, candidate: string): Promise<boolean> {
  let current: string | null = candidate;
  for (let i = 0; current && i < 50; i++) {
    if (current === categoryId) return true;
    const doc: { parent?: Types.ObjectId | null } | null = await Category.findById(current).select("parent").lean();
    current = doc?.parent ? String(doc.parent) : null;
  }
  return false;
}

/** Add or update a category / tag. */
export async function saveTerm(
  input: SaveTermInput,
): Promise<ActionResult<{ id: string; name: string; slug: string }>> {
  await requireUser("manage_categories");
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const d = parsed.data;
  const label = d.kind === "category" ? "category" : "tag";
  const Model = (d.kind === "category" ? Category : Tag) as typeof Tag;
  await dbConnect();

  if (d.id && !Types.ObjectId.isValid(d.id)) return fail(`This ${label} no longer exists.`);
  const existing = d.id ? await Model.findById(d.id).select("_id").lean() : null;
  if (d.id && !existing) return fail(`This ${label} no longer exists.`);

  const name = plainText(d.name);
  if (!name) return fail("A name is required.");

  let parent: Types.ObjectId | null = null;
  if (d.kind === "category" && d.parent) {
    if (!Types.ObjectId.isValid(d.parent) || !(await Category.exists({ _id: d.parent }))) {
      return fail("The parent category no longer exists.");
    }
    if (d.id && (await isSelfOrDescendant(d.id, d.parent))) {
      return fail("A category can't be placed inside itself or one of its sub-categories.");
    }
    parent = new Types.ObjectId(d.parent);
  }

  // Same name at the same level would be confusing (WordPress refuses it too).
  const sameName = await Model.findOne({
    name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
    ...(d.kind === "category" ? { parent } : {}),
    ...(existing ? { _id: { $ne: existing._id } } : {}),
  })
    .select("_id")
    .lean();
  if (sameName) {
    return fail(
      d.kind === "category"
        ? "A category with that name already exists at this level."
        : "A tag with that name already exists.",
    );
  }

  const wanted = slugify(d.slug) || slugify(name);
  if (d.slug.trim() && !slugify(d.slug)) return fail("The slug can only use letters, numbers and hyphens.");
  const slug = await uniqueSlug(Model, wanted, existing?._id, label);
  const fields = { name, slug, description: plainText(d.description), ...(d.kind === "category" ? { parent } : {}) };

  const saved = existing
    ? await Model.findByIdAndUpdate(existing._id, { $set: fields }, { returnDocument: "after" }).lean()
    : (await Model.create(fields)).toObject();
  if (!saved) return fail(`This ${label} no longer exists.`);

  revalidatePublicContent();
  return { ok: true, id: String(saved._id), name: saved.name, slug: saved.slug };
}

/** Delete categories / tags. Posts keep existing; they just lose the term. Sub-categories move up a level. */
export async function deleteTerms(input: { kind: TermKind; ids: string[] }): Promise<ActionResult<{ done: number }>> {
  await requireUser("manage_categories");
  const parsed = z.object({ kind: kindSchema, ids: z.array(z.string()).min(1).max(500) }).safeParse(input);
  if (!parsed.success) return fail("Select one or more items first.");
  const ids = parsed.data.ids.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
  await dbConnect();

  let done = 0;
  if (parsed.data.kind === "category") {
    const cats = await Category.find({ _id: { $in: ids } })
      .select("parent")
      .lean();
    for (const c of cats) {
      // Children take the deleted category's place in the tree.
      await Category.updateMany({ parent: c._id }, { $set: { parent: c.parent ?? null } });
      await Post.updateMany({ categories: c._id }, { $pull: { categories: c._id } });
      await Category.deleteOne({ _id: c._id });
      done++;
    }
  } else {
    await Post.updateMany({ tags: { $in: ids } }, { $pull: { tags: { $in: ids } } });
    done = (await Tag.deleteMany({ _id: { $in: ids } })).deletedCount ?? 0;
  }

  revalidatePublicContent();
  return { ok: true, done };
}
