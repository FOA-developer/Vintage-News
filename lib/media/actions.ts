"use server";

import { Types, type QueryFilter } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { cloudinaryConfig, destroyImage, signParams, UPLOAD_FOLDER } from "@/lib/cloudinary";
import type { ActionResult, MediaItem } from "@/lib/posts/types";
import { revalidatePublicContent } from "@/lib/public/cache";
import { escapeRegex } from "@/lib/regex";
import { plainText } from "@/lib/sanitize";
import { Media, Post, type PostDoc } from "@/models";
import { LIBRARY_PAGE_SIZE, type LibraryItem, type MediaUsage } from "./types";

const fail = (error: string) => ({ ok: false as const, error });

/** Signed parameters so the browser can upload straight to Cloudinary (the API secret never leaves the server). */
export async function signUpload(): Promise<
  ActionResult<{ cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }>
> {
  await requireUser("upload_files");
  const cfg = cloudinaryConfig();
  if (!cfg) return fail("Image uploads are not configured (Cloudinary settings missing).");
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ folder: UPLOAD_FOLDER, timestamp }, cfg.apiSecret);
  return { ok: true, cloudName: cfg.cloudName, apiKey: cfg.apiKey, timestamp, folder: UPLOAD_FOLDER, signature };
}

const registerSchema = z.object({
  publicId: z.string().min(1).max(300),
  version: z.union([z.number(), z.string()]),
  signature: z.string().min(10).max(100),
  secureUrl: z.url().max(1000),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  alt: z.string().max(300),
});

/**
 * Record an upload in the Media collection. Cloudinary's response signature is checked,
 * so only genuine uploads to our account (in our folder) can be registered.
 */
export async function registerMedia(
  input: z.infer<typeof registerSchema>,
): Promise<ActionResult<{ media: MediaItem }>> {
  const user = await requireUser("upload_files");
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid upload details.");
  const cfg = cloudinaryConfig();
  if (!cfg) return fail("Image uploads are not configured.");
  const d = parsed.data;

  const expected = signParams({ public_id: d.publicId, version: d.version }, cfg.apiSecret);
  if (expected !== d.signature) return fail("Upload could not be verified.");
  if (
    !d.publicId.startsWith(`${UPLOAD_FOLDER}/`) ||
    !d.secureUrl.startsWith(`https://res.cloudinary.com/${cfg.cloudName}/image/upload/`)
  ) {
    return fail("Upload could not be verified.");
  }

  await dbConnect();
  const media = await Media.findOneAndUpdate(
    { publicId: d.publicId },
    {
      $setOnInsert: {
        url: d.secureUrl,
        publicId: d.publicId,
        alt: plainText(d.alt),
        width: d.width,
        height: d.height,
        uploadedBy: user.id,
      },
    },
    { upsert: true, returnDocument: "after" },
  ).lean();
  if (!media) return fail("Could not save the image.");
  return {
    ok: true,
    media: {
      id: String(media._id),
      url: media.url,
      publicId: media.publicId,
      alt: media.alt ?? "",
      width: media.width ?? undefined,
      height: media.height ?? undefined,
    },
  };
}

const PAGE_SIZE = 30;

/** Media library grid (newest first). */
export async function listMedia(page = 1): Promise<{ items: MediaItem[]; hasMore: boolean }> {
  await requireUser("upload_files");
  await dbConnect();
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const docs = await Media.find()
    .select("url publicId alt width height")
    .sort({ createdAt: -1, _id: -1 })
    .skip((p - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE + 1)
    .lean();
  return {
    items: docs.slice(0, PAGE_SIZE).map((m) => ({
      id: String(m._id),
      url: m.url,
      publicId: m.publicId,
      alt: m.alt ?? "",
      width: m.width ?? undefined,
      height: m.height ?? undefined,
    })),
    hasMore: docs.length > PAGE_SIZE,
  };
}

// ───────────────────────────── Media Library screen ─────────────────────────────

const canEditMedia = (user: { id: string; role: Parameters<typeof can>[0] }, uploadedBy: unknown) =>
  can(user.role, "edit_others_posts") || String(uploadedBy ?? "") === user.id;

const libraryQuery = z.object({
  page: z.number().int().min(1).max(10_000).default(1),
  s: z.string().trim().max(100).default(""),
  mine: z.boolean().default(false),
});

/** Library grid: newest first, searchable by alt text or file name, 40 at a time. */
export async function listLibrary(
  input: z.input<typeof libraryQuery>,
): Promise<{ items: LibraryItem[]; hasMore: boolean; total: number }> {
  const user = await requireUser("upload_files");
  const q = libraryQuery.parse(input);
  await dbConnect();

  const filter: Record<string, unknown> = {};
  if (q.s) {
    const rx = new RegExp(escapeRegex(q.s), "i");
    filter.$or = [{ alt: rx }, { publicId: rx }];
  }
  if (q.mine) filter.uploadedBy = new Types.ObjectId(user.id);

  const [total, docs] = await Promise.all([
    Media.countDocuments(filter),
    Media.find(filter)
      .select("url publicId alt width height createdAt uploadedBy")
      .populate<{ uploadedBy: { _id: Types.ObjectId; name: string } | null }>("uploadedBy", "name")
      .sort({ createdAt: -1, _id: -1 })
      .skip((q.page - 1) * LIBRARY_PAGE_SIZE)
      .limit(LIBRARY_PAGE_SIZE)
      .lean(),
  ]);

  return {
    total,
    hasMore: q.page * LIBRARY_PAGE_SIZE < total,
    items: docs.map((m) => ({
      id: String(m._id),
      url: m.url,
      publicId: m.publicId,
      alt: m.alt ?? "",
      width: m.width ?? undefined,
      height: m.height ?? undefined,
      createdAt: new Date(m.createdAt).toISOString(),
      uploadedBy: m.uploadedBy ? { id: String(m.uploadedBy._id), name: m.uploadedBy.name } : null,
      canEdit: canEditMedia(user, m.uploadedBy?._id),
    })),
  };
}

/** Where an image is used: posts with it as the featured image or inside their text. */
export async function getMediaUsage(id: string): Promise<MediaUsage> {
  await requireUser("upload_files");
  if (!Types.ObjectId.isValid(id)) return { posts: [], total: 0 };
  await dbConnect();
  const media = await Media.findById(id).select("publicId").lean();
  if (!media) return { posts: [], total: 0 };
  const filter: QueryFilter<PostDoc> = {
    status: { $ne: "trash" },
    $or: [{ "featuredImage.publicId": media.publicId }, { content: { $regex: escapeRegex(media.publicId) } }],
  };
  const [total, posts] = await Promise.all([
    Post.countDocuments(filter).maxTimeMS(8000),
    Post.find(filter).select("title").sort({ updatedAt: -1 }).limit(10).maxTimeMS(8000).lean(),
  ]).catch(() => [0, []] as const);
  return { total, posts: posts.map((p) => ({ id: String(p._id), title: p.title })) };
}

export async function updateMediaAlt(input: { id: string; alt: string }): Promise<ActionResult> {
  const user = await requireUser("upload_files");
  const parsed = z
    .object({ id: z.string(), alt: z.string().max(300, "Alt text is too long (300 characters).") })
    .safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!Types.ObjectId.isValid(parsed.data.id)) return fail("That image no longer exists.");
  await dbConnect();
  const media = await Media.findById(parsed.data.id).select("uploadedBy").lean();
  if (!media) return fail("That image no longer exists.");
  if (!canEditMedia(user, media.uploadedBy)) return fail("You can only edit images you uploaded.");
  await Media.updateOne({ _id: parsed.data.id }, { $set: { alt: plainText(parsed.data.alt) } });
  return { ok: true };
}

/** Delete images from Cloudinary and the library. Posts still using them will show the "VNN" placeholder. */
export async function deleteMedia(ids: string[]): Promise<ActionResult<{ deleted: string[]; failed: number }>> {
  const user = await requireUser("upload_files");
  const valid = z.array(z.string()).min(1).max(100).safeParse(ids);
  if (!valid.success) return fail("Nothing selected.");
  await dbConnect();
  const docs = await Media.find({ _id: { $in: valid.data.filter((id) => Types.ObjectId.isValid(id)) } })
    .select("publicId uploadedBy")
    .lean();
  const allowed = docs.filter((d) => canEditMedia(user, d.uploadedBy));
  if (!allowed.length) return fail("You can only delete images you uploaded.");

  const deleted: string[] = [];
  for (const d of allowed) {
    if (await destroyImage(d.publicId)) {
      await Media.deleteOne({ _id: d._id });
      // Clear it from posts that used it as their featured image.
      await Post.updateMany(
        { "featuredImage.publicId": d.publicId },
        { $set: { featuredImage: { url: "", publicId: "", alt: "" } } },
      );
      deleted.push(String(d._id));
    }
  }
  if (deleted.length) revalidatePublicContent();
  const failed = allowed.length - deleted.length;
  if (!deleted.length)
    return fail("The image could not be deleted from Cloudinary. Check your connection and try again.");
  return { ok: true, deleted, failed };
}
