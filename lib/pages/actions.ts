"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/posts/types";
import { getDefaultPage } from "@/lib/public/default-pages";
import { revalidatePublicContent } from "@/lib/public/cache";
import { readSettings } from "@/lib/settings/get";
import { Page } from "@/models";

const ids = z
  .array(z.string().refine((v) => Types.ObjectId.isValid(v)))
  .min(1)
  .max(100);

function done() {
  revalidatePath("/admin/pages");
  revalidatePublicContent();
}

/** Trash / Restore / Delete Permanently (one or many). */
export async function pagesAction(input: {
  ids: string[];
  action: "trash" | "restore" | "delete";
}): Promise<ActionResult<{ count: number }>> {
  await requireUser("edit_pages");
  const parsed = z.object({ ids, action: z.enum(["trash", "restore", "delete"]) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Select one or more pages first." };
  const { action } = parsed.data;
  await dbConnect();

  let count = 0;
  if (action === "delete") {
    count = (await Page.deleteMany({ _id: { $in: parsed.data.ids }, status: "trash" })).deletedCount;
  } else {
    // Restored pages come back as drafts (like WordPress), so nothing goes live by accident.
    const filter =
      action === "trash"
        ? { _id: { $in: parsed.data.ids }, status: { $ne: "trash" as const } }
        : { _id: { $in: parsed.data.ids }, status: "trash" as const };
    const status = action === "trash" ? ("trash" as const) : ("draft" as const);
    count = (await Page.updateMany(filter, { $set: { status } })).modifiedCount;
  }
  done();
  return { ok: true, count };
}

/**
 * Turn a built-in page (About Us) into a real, editable page with the same text and address.
 * It stays published, so the live page doesn't change until it's edited.
 */
export async function customizeDefaultPage(slug: string): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser("edit_pages");
  await dbConnect();
  const def = getDefaultPage(slug, await readSettings());
  if (!def) return { ok: false, error: "Unknown page." };
  await dbConnect();
  const existing = await Page.findOne({ slug: def.slug }).select("_id").lean();
  if (existing) return { ok: true, id: String(existing._id) };
  const page = await Page.create({
    title: def.title,
    slug: def.slug,
    content: def.content,
    status: "publish",
    author: user.id,
  });
  done();
  return { ok: true, id: String(page._id) };
}
