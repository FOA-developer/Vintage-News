import "server-only";
import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/posts/types";
import { uniquePublicSlug } from "@/lib/posts/slug";
import { revalidatePublicContent } from "@/lib/public/cache";
import { plainText, sanitizePostHtml } from "@/lib/sanitize";
import { Page } from "@/models";
import type { SavedPage } from "./types";

const saveSchema = z.object({
  id: z
    .string()
    .refine((v) => Types.ObjectId.isValid(v))
    .nullable(),
  title: z.string().max(300, "The title is too long."),
  slug: z.string().max(200),
  content: z.string().max(2_000_000, "The page is too long."),
  status: z.enum(["publish", "draft"]),
  seo: z.object({ metaTitle: z.string().max(200), metaDescription: z.string().max(400) }),
});

/** Create or update a page (Save Draft / Publish / Update). Called from the page editor's route handler. */
export async function savePageAs(user: SessionUser, input: unknown): Promise<ActionResult<SavedPage>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;
  await dbConnect();

  const existing = d.id ? await Page.findById(d.id).select("status").lean() : null;
  if (d.id && !existing) return { ok: false, error: "This page no longer exists." };

  const title = plainText(d.title).trim();
  if (d.status === "publish" && !title) return { ok: false, error: "Please add a title before publishing." };

  const doc = {
    title: title || "(no title)",
    slug: await uniquePublicSlug(d.slug || title, { page: existing?._id }, "page"),
    content: sanitizePostHtml(d.content),
    status: d.status,
    seo: { metaTitle: plainText(d.seo.metaTitle).trim(), metaDescription: plainText(d.seo.metaDescription).trim() },
  };

  const saved = existing
    ? await Page.findByIdAndUpdate(existing._id, { $set: doc }, { returnDocument: "after" }).lean()
    : (await Page.create({ ...doc, author: user.id })).toObject();
  if (!saved) return { ok: false, error: "This page no longer exists." };

  if (d.status === "publish" || existing?.status === "publish") revalidatePublicContent();
  return {
    ok: true,
    id: String(saved._id),
    slug: saved.slug,
    status: saved.status,
    updatedAt: new Date(saved.updatedAt).toISOString(),
  };
}
