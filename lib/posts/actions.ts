"use server";

import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { can } from "@/lib/auth/roles";
import { requireUser, type SessionUser } from "@/lib/auth/session";
import { canDeletePost, canEditPost } from "@/lib/posts/permissions";
import { getCategoryOptions } from "@/lib/posts/queries";
import { uniquePublicSlug, uniqueSlug } from "@/lib/posts/slug";
import type { ActionResult, CategoryOption, TermRef } from "@/lib/posts/types";
import { plainText, sanitizePostHtml } from "@/lib/sanitize";
import { slugify } from "@/lib/slugify";
import { Category, Post, Tag, type PostStatus } from "@/models";

import {
  fail,
  isoDate,
  objectId,
  ref,
  resolveTags,
  revalidatePublic,
  validCategoryIds,
  type LoadedPost,
} from "./shared";

// ───────────────────────────── quick edit ─────────────────────────────

const quickEditSchema = z.object({
  id: objectId,
  title: z.string().min(1, "Title is required.").max(300),
  slug: z.string().max(200),
  publishedAt: isoDate,
  status: z.enum(["draft", "pending", "publish"]),
  categories: z.array(z.string()).max(50),
  tags: z.array(z.string().max(100)).max(40),
});

export async function quickEditPost(input: z.infer<typeof quickEditSchema>): Promise<ActionResult> {
  const user = await requireUser("edit_posts");
  const parsed = quickEditSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;
  await dbConnect();

  const post = await Post.findById(data.id)
    .select("author status publishedAt")
    .lean<LoadedPost & { publishedAt: Date | null }>();
  if (!post) return fail("This post no longer exists.");
  if (!canEditPost(user, ref(post))) return fail("Sorry, you are not allowed to edit this post.");

  const status: PostStatus = data.status === "publish" && !can(user.role, "publish_posts") ? "pending" : data.status;
  let publishedAt = data.publishedAt ? new Date(data.publishedAt) : post.publishedAt;
  if (status === "publish" && !publishedAt) publishedAt = new Date();

  await Post.updateOne(
    { _id: post._id },
    {
      $set: {
        title: plainText(data.title) || "(no title)",
        slug: await uniquePublicSlug(data.slug || data.title, { post: post._id }),
        status,
        publishedAt,
        categories: await validCategoryIds(data.categories),
        tags: await resolveTags(data.tags),
      },
    },
  );
  revalidatePublic();
  return { ok: true };
}

// ───────────────────────────── bulk & row actions ─────────────────────────────

const bulkSchema = z.object({
  ids: z.array(objectId).min(1, "No posts selected.").max(200),
  action: z.enum(["trash", "restore", "delete", "edit"]),
  edit: z
    .object({
      status: z.enum(["draft", "pending", "publish"]).nullable(),
      addCategories: z.array(z.string()).max(50),
      addTags: z.array(z.string().max(100)).max(40),
      featured: z.boolean().nullable(),
      breaking: z.boolean().nullable(),
    })
    .optional(),
});
export type BulkInput = z.infer<typeof bulkSchema>;

export async function bulkPosts(
  input: BulkInput,
): Promise<ActionResult<{ done: number; skipped: number; ids: string[] }>> {
  const user = await requireUser("edit_posts");
  const parsed = bulkSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { ids, action, edit } = parsed.data;
  await dbConnect();

  const posts = await Post.find({ _id: { $in: ids } })
    .select("author status statusBeforeTrash")
    .lean<LoadedPost[]>();
  const allowed = posts.filter((p) =>
    action === "edit"
      ? canEditPost(user, ref(p))
      : canDeletePost(user, { ...ref(p), status: p.statusBeforeTrash ?? p.status }),
  );
  const allowedIds = allowed.map((p) => p._id);

  if (action === "trash") {
    for (const p of allowed.filter((p) => p.status !== "trash")) {
      await Post.updateOne({ _id: p._id }, { $set: { status: "trash", statusBeforeTrash: p.status } });
    }
  } else if (action === "restore") {
    for (const p of allowed.filter((p) => p.status === "trash")) {
      let back: PostStatus = p.statusBeforeTrash && p.statusBeforeTrash !== "trash" ? p.statusBeforeTrash : "draft";
      if (back === "publish" && !can(user.role, "publish_posts")) back = "draft";
      await Post.updateOne({ _id: p._id }, { $set: { status: back, statusBeforeTrash: null } });
    }
  } else if (action === "delete") {
    // Permanent delete only from the Trash (same as WordPress).
    await Post.deleteMany({ _id: { $in: allowed.filter((p) => p.status === "trash").map((p) => p._id) } });
  } else if (action === "edit" && edit) {
    const set: Record<string, unknown> = {};
    if (edit.status)
      set.status = edit.status === "publish" && !can(user.role, "publish_posts") ? "pending" : edit.status;
    if (edit.featured !== null) set.isFeatured = edit.featured;
    if (edit.breaking !== null) set.isBreaking = edit.breaking;
    const addToSet: Record<string, unknown> = {};
    const cats = await validCategoryIds(edit.addCategories);
    const tags = await resolveTags(edit.addTags);
    if (cats.length) addToSet.categories = { $each: cats };
    if (tags.length) addToSet.tags = { $each: tags };
    const targets = allowed.filter((p) => p.status !== "trash").map((p) => p._id);
    if (Object.keys(set).length || Object.keys(addToSet).length) {
      await Post.updateMany(
        { _id: { $in: targets } },
        {
          ...(Object.keys(set).length ? { $set: set } : {}),
          ...(Object.keys(addToSet).length ? { $addToSet: addToSet } : {}),
        },
      );
      if (set.status === "publish") {
        await Post.updateMany({ _id: { $in: targets }, publishedAt: null }, { $set: { publishedAt: new Date() } });
      }
    }
  }

  revalidatePublic();
  return { ok: true, done: allowedIds.length, skipped: ids.length - allowedIds.length, ids: allowedIds.map(String) };
}

/** Delete every post in the Trash that this user may delete. */
export async function emptyTrash(): Promise<ActionResult<{ done: number }>> {
  const user = await requireUser("delete_posts");
  await dbConnect();
  const filter = can(user.role, "delete_others_posts")
    ? { status: "trash" as const }
    : { status: "trash" as const, author: new Types.ObjectId(user.id) };
  const { deletedCount } = await Post.deleteMany(filter);
  return { ok: true, done: deletedCount ?? 0 };
}

// ───────────────────────────── categories & tags (editor boxes) ─────────────────────────────

const addCategorySchema = z.object({
  name: z.string().trim().min(1, "Enter a category name.").max(120),
  parent: z.string().nullable(),
});

export async function addCategory(
  input: z.infer<typeof addCategorySchema>,
): Promise<ActionResult<{ category: CategoryOption; categories: CategoryOption[] }>> {
  await requireUser("manage_categories");
  const parsed = addCategorySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  await dbConnect();
  const name = plainText(parsed.data.name);
  const parent = parsed.data.parent && Types.ObjectId.isValid(parsed.data.parent) ? parsed.data.parent : null;
  if (parent && !(await Category.exists({ _id: parent }))) return fail("The parent category no longer exists.");
  const existing = await Category.findOne({ slug: slugify(name), parent }).lean();
  const cat =
    existing ??
    (await Category.create({ name, slug: await uniqueSlug(Category, name), parent, description: "" })).toObject();
  const categories = await getCategoryOptions();
  return { ok: true, category: categories.find((c) => c.id === String(cat._id))!, categories };
}

/** Tag suggestions while typing (prefix match on name). */
export async function searchTags(query: string): Promise<TermRef[]> {
  await requireUser("edit_posts");
  const q = plainText(String(query)).slice(0, 60);
  if (!q) return [];
  await dbConnect();
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tags = await Tag.find({ name: { $regex: `^${escaped}`, $options: "i" } })
    .select("name slug")
    .sort({ name: 1 })
    .limit(10)
    .lean();
  return tags.map((t) => ({ id: String(t._id), name: t.name, slug: t.slug }));
}



// ───────────────────────────── quick draft (dashboard) ─────────────────────────────

const quickDraftSchema = z.object({
  title: z.string().max(300),
  content: z.string().max(20_000),
});

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Save an idea as a draft from the Dashboard (plain text; blank lines start new paragraphs). */
export async function quickDraft(input: z.infer<typeof quickDraftSchema>): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser("edit_posts");
  const parsed = quickDraftSchema.safeParse(input);
  if (!parsed.success) return fail("That draft is too long for Quick Draft. Use Add Post instead.");
  const title = plainText(parsed.data.title);
  const text = parsed.data.content.replace(/\r\n?/g, "\n").trim();
  if (!title && !text) return fail("Add a title or some content first.");
  await dbConnect();

  const content = sanitizePostHtml(
    text
      .split(/\n{2,}/)
      .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
      .join(""),
  );
  const post = await Post.create({
    title: title || "(no title)",
    slug: await uniquePublicSlug(title, {}, "untitled"),
    content,
    status: "draft",
    author: new Types.ObjectId(user.id),
  });
  return { ok: true, id: String(post._id) };
}

export type { SessionUser };
