"use server";

import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { cloudinaryConfig, signParams, UPLOAD_FOLDER } from "@/lib/cloudinary";
import type { ActionResult, MediaItem } from "@/lib/posts/types";
import { plainText } from "@/lib/sanitize";
import { Media } from "@/models";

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
export async function registerMedia(input: z.infer<typeof registerSchema>): Promise<ActionResult<{ media: MediaItem }>> {
  const user = await requireUser("upload_files");
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid upload details.");
  const cfg = cloudinaryConfig();
  if (!cfg) return fail("Image uploads are not configured.");
  const d = parsed.data;

  const expected = signParams({ public_id: d.publicId, version: d.version }, cfg.apiSecret);
  if (expected !== d.signature) return fail("Upload could not be verified.");
  if (!d.publicId.startsWith(`${UPLOAD_FOLDER}/`) || !d.secureUrl.startsWith(`https://res.cloudinary.com/${cfg.cloudName}/image/upload/`)) {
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
    media: { id: String(media._id), url: media.url, publicId: media.publicId, alt: media.alt ?? "", width: media.width ?? undefined, height: media.height ?? undefined },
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
