"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/posts/types";
import { revalidatePublicContent } from "@/lib/public/cache";
import { plainText } from "@/lib/sanitize";
import { Settings } from "@/models";
import { readSettings } from "./get";
import type { SiteSettings } from "./types";

const text = (max: number) =>
  z
    .string()
    .max(max)
    .transform((s) => plainText(s).trim());
const url = (what: string) =>
  z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^https:\/\/[^\s]+\.[^\s]+$/i.test(v),
      `${what}: enter the full web address, starting with https://`,
    );
const slugList = z.array(z.string().regex(/^[a-z0-9-]{1,200}$/)).max(30);

const generalSchema = z.object({
  general: z.object({
    tagline: text(120).refine((v) => v.length > 0, "Please enter a tagline."),
    description: text(300),
  }),
  contact: z.object({
    phone: text(40).refine((v) => v === "" || /^[+\d][\d\s()-]{5,}$/.test(v), "Please enter a valid phone number."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .refine((v) => v === "" || z.email().safeParse(v).success, "Please enter a valid email address."),
    address: text(300),
  }),
  social: z.object({
    facebook: url("Facebook"),
    x: url("X (Twitter)"),
    instagram: url("Instagram"),
    youtube: url("YouTube"),
    whatsappChannel: url("WhatsApp Channel"),
    telegram: url("Telegram"),
  }),
  reading: z.object({ mainNav: slugList, homeSections: slugList }),
});

const seoSchema = z.object({
  seo: z.object({
    homeTitle: text(120),
    homeDescription: text(300),
    shareImage: z.object({
      url: z
        .string()
        .max(1000)
        .refine(
          (u) => u === "" || u.startsWith("https://res.cloudinary.com/"),
          "Choose the image from the Media Library.",
        ),
      publicId: z.string().max(300),
      alt: text(300),
    }),
    // Search Console gives either the bare code or a whole <meta> tag: keep just the code.
    googleVerification: z.string().max(500).transform(verificationCode),
    bingVerification: z.string().max(500).transform(verificationCode),
    discourageSearch: z.boolean(),
    noindexTags: z.boolean(),
  }),
});

function verificationCode(input: string): string {
  const fromTag = input.match(/content=["']([^"']+)["']/i)?.[1];
  return (fromTag ?? input)
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 200);
}

async function store(patch: Partial<SiteSettings>) {
  await dbConnect();
  const current = await readSettings();
  await Settings.updateOne({ _id: "site" }, { $set: { data: { ...current, ...patch } } }, { upsert: true });
  revalidatePublicContent();
  revalidatePath("/admin", "layout");
}

const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";

/** Settings screen: site identity, contact details, social links, menu and homepage sections. */
export async function saveGeneralSettings(input: unknown): Promise<ActionResult> {
  await requireUser("manage_options");
  const parsed = generalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  await store(parsed.data);
  return { ok: true };
}

/** SEO screen. */
export async function saveSeoSettings(input: unknown): Promise<ActionResult> {
  await requireUser("manage_options");
  const parsed = seoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  await store(parsed.data);
  return { ok: true };
}
