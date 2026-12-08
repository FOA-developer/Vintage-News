import "server-only";
import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { can } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";
import { canEditPost } from "@/lib/posts/permissions";
import { uniquePublicSlug } from "@/lib/posts/slug";
import type { ActionResult, SavedPost } from "@/lib/posts/types";
import { plainText, sanitizePostHtml } from "@/lib/sanitize";
import { Post, type PostStatus } from "@/models";
import {
  fail,
  featuredImageSchema,
  isoDate,
  objectId,
  ref,
  resolveTags,
  revalidatePublic,
  validCategoryIds,
  type LoadedPost,
} from "./shared";

/*
 * Saving from the post editor. Served by POST /api/admin/posts/save (a route handler, not a server
 * action) so that revalidating public pages doesn't re-render, and remount, the editor mid-edit.
 */

// ───────────────────────────── save (editor) ─────────────────────────────

export const saveSchema = z.object({
  id: objectId.optional(),
  /** save: keep the status chosen in the Publish box · publish: publish (or submit for review) · autosave */
  intent: z.enum(["save", "publish", "autosave"]),
  status: z.enum(["draft", "pending", "publish"]),
  title: z.string().max(300),
  slug: z.string().max(200),
  content: z.string().max(2_000_000),
  excerpt: z.string().max(2000),
  featuredImage: featuredImageSchema,
  visibility: z.enum(["public", "private"]),
  publishedAt: isoDate,
  categories: z.array(z.string()).max(50),
  tags: z.array(z.string().max(100)).max(40),
  seo: z.object({ metaTitle: z.string().max(200), metaDescription: z.string().max(400) }),
  isFeatured: z.boolean(),
  isBreaking: z.boolean(),
});
export type SavePostInput = z.infer<typeof saveSchema>;

export async function savePostAs(user: SessionUser, input: unknown): Promise<ActionResult<SavedPost>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;
  await dbConnect();

  const existing = data.id
    ? await Post.findById(data.id).select("author status publishedAt").lean<LoadedPost & { publishedAt: Date | null }>()
    : null;
  if (data.id && !existing) return fail("This post no longer exists.");
  if (existing && !canEditPost(user, ref(existing))) return fail("Sorry, you are not allowed to edit this post.");
  if (existing?.status === "trash") return fail("This post is in the Trash. Restore it before editing.");

  const canPublish = can(user.role, "publish_posts");
  let status: PostStatus;
  if (data.intent === "autosave") {
    if (existing?.status === "publish") return fail("Published posts are not autosaved to the site.");
    status = existing?.status ?? "draft";
  } else if (data.intent === "publish") {
    status = canPublish ? "publish" : "pending";
  } else {
    status = data.status === "publish" && !canPublish ? "pending" : data.status;
  }

  const title = plainText(data.title);
  if (status === "publish" && !title) return fail("Please add a title before publishing.");

  let publishedAt: Date | null = data.publishedAt ? new Date(data.publishedAt) : null;
  if (status === "publish" && !publishedAt) publishedAt = existing?.publishedAt ?? new Date();

  const doc = {
    title: title || "(no title)",
    slug: await uniquePublicSlug(data.slug || title, { post: existing?._id }, "untitled"),
    content: sanitizePostHtml(data.content),
    excerpt: plainText(data.excerpt).slice(0, 1000),
    featuredImage: data.featuredImage
      ? { url: data.featuredImage.url, publicId: data.featuredImage.publicId, alt: plainText(data.featuredImage.alt) }
      : { url: "", publicId: "", alt: "" },
    status,
    visibility: data.visibility,
    publishedAt,
    categories: await validCategoryIds(data.categories),
    tags: await resolveTags(data.tags),
    seo: { metaTitle: plainText(data.seo.metaTitle), metaDescription: plainText(data.seo.metaDescription) },
    isFeatured: data.isFeatured,
    isBreaking: data.isBreaking,
  };

  const saved = existing
    ? await Post.findByIdAndUpdate(existing._id, { $set: doc }, { returnDocument: "after" }).lean()
    : (await Post.create({ ...doc, author: new Types.ObjectId(user.id) })).toObject();
  if (!saved) return fail("This post no longer exists.");

  if (status === "publish" || existing?.status === "publish") revalidatePublic();

  const scheduled = status === "publish" && !!publishedAt && publishedAt.getTime() > Date.now();
  const message =
    data.intent === "autosave"
      ? "Draft saved."
      : status === "publish"
        ? scheduled
          ? "Post scheduled."
          : existing?.status === "publish"
            ? "Post updated."
            : "Post published."
        : status === "pending"
          ? "Post submitted for review."
          : "Draft saved.";

  return {
    ok: true,
    id: String(saved._id),
    slug: saved.slug,
    status: saved.status,
    publishedAt: saved.publishedAt ? new Date(saved.publishedAt).toISOString() : null,
    updatedAt: new Date(saved.updatedAt as Date).toISOString(),
    message,
  };
}
