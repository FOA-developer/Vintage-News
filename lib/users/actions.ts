"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { hashPassword, verifyPassword, PASSWORD_MAX_BYTES, PASSWORD_MIN } from "@/lib/auth/password";
import { createResetLink } from "@/lib/auth/reset-link";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { createSession, requireUser, type SessionUser } from "@/lib/auth/session";
import { sendMail } from "@/lib/mail";
import type { ActionResult } from "@/lib/posts/types";
import { revalidatePublicContent } from "@/lib/public/cache";
import { rateLimit } from "@/lib/rate-limit";
import { plainText } from "@/lib/sanitize";
import { siteConfig } from "@/lib/site";
import { PasswordResetToken, Post, User } from "@/models";

const fail = (error: string) => ({ ok: false as const, error });

const NEW_USER_LINK_TTL = 24 * 60 * 60 * 1000; // 24 hours, like WordPress
const RESET_LINK_TTL = 60 * 60 * 1000; // 1 hour

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `The password must be at least ${PASSWORD_MIN} characters.`)
  .refine(
    (p) => Buffer.byteLength(p, "utf8") <= PASSWORD_MAX_BYTES,
    "The password is too long (72 characters maximum).",
  );
const nameSchema = z.string().trim().min(1, "Please enter a name.").max(120, "That name is too long.");
const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address."));
const roleSchema = z.enum(USER_ROLES, "Please choose a role.");
const avatarSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((u) => u === "" || u.startsWith("https://res.cloudinary.com/"), "Choose the picture from the Media Library.");
const idSchema = z.string().refine((v) => Types.ObjectId.isValid(v), "Unknown user.");

const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form.";

async function emailTaken(email: string, exceptId?: string) {
  const other = await User.findOne({ email }).select("_id").lean();
  return !!other && String(other._id) !== exceptId;
}

/** Number of administrators other than this user. */
const otherAdmins = (id: string) => User.countDocuments({ role: "administrator", _id: { $ne: id } });

function refresh() {
  revalidatePath("/admin/users");
  revalidatePath("/admin", "layout");
}

async function mailNewUser(user: { name: string; email: string }, link: string, addedBy: SessionUser) {
  await sendMail({
    to: user.email,
    subject: `[${siteConfig.name}] Your account`,
    text: [
      `Hi ${user.name},`,
      "",
      `${addedBy.name} has created an account for you on ${siteConfig.name}.`,
      "",
      `Username / email: ${user.email}`,
      "",
      "To choose your password, visit the following address (valid for 24 hours):",
      link,
      "",
      `Then log in at: ${siteConfig.url}/admin/login`,
    ].join("\n"),
  });
}

async function mailReset(user: { name: string; email: string }, link: string) {
  await sendMail({
    to: user.email,
    subject: `[${siteConfig.name}] Password Reset`,
    text: [
      `Hi ${user.name},`,
      "",
      `A site administrator has asked for your password on ${siteConfig.name} to be reset.`,
      "",
      "To choose a new password, visit the following address (valid for 1 hour):",
      link,
      "",
      "If you did not expect this, you can ignore this email: your current password still works.",
    ].join("\n"),
  });
}

// ───────────────────────────── Add user ─────────────────────────────

const createSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: roleSchema,
  password: passwordSchema,
  sendEmail: z.boolean(),
});

export async function createUser(
  input: z.input<typeof createSchema>,
): Promise<ActionResult<{ id: string; emailed: boolean; emailError?: string }>> {
  const me = await requireUser("manage_users");
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;

  await dbConnect();
  if (await emailTaken(d.email)) return fail("That email address is already used by another user.");

  const user = await User.create({
    name: plainText(d.name),
    email: d.email,
    role: d.role,
    passwordHash: await hashPassword(d.password),
  });
  refresh();

  let emailed = false;
  let emailError: string | undefined;
  if (d.sendEmail) {
    try {
      await mailNewUser(user, await createResetLink(user._id, NEW_USER_LINK_TTL), me);
      emailed = true;
    } catch (err) {
      console.error("New user email failed:", err);
      emailError = "The user was added, but the welcome email could not be sent. Give them their password yourself.";
    }
  }
  return { ok: true, id: String(user._id), emailed, emailError };
}

// ───────────────────────────── Edit user (admin) ─────────────────────────────

const updateSchema = z.object({
  id: idSchema,
  name: nameSchema,
  email: emailSchema,
  role: roleSchema,
  avatarUrl: avatarSchema,
});

export async function updateUser(input: z.input<typeof updateSchema>): Promise<ActionResult> {
  const me = await requireUser("manage_users");
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;

  await dbConnect();
  const current = await User.findById(d.id).select("role").lean();
  if (!current) return fail("That user no longer exists.");
  if (await emailTaken(d.email, d.id)) return fail("That email address is already used by another user.");
  if (d.role !== current.role) {
    if (d.id === me.id) return fail("You can't change your own role. Ask another administrator.");
    if (current.role === "administrator" && (await otherAdmins(d.id)) === 0) {
      return fail("This is the only administrator, so their role can't be changed.");
    }
  }

  await User.updateOne(
    { _id: d.id },
    { $set: { name: plainText(d.name), email: d.email, role: d.role, avatarUrl: d.avatarUrl } },
  );
  refresh();
  revalidatePublicContent(); // bylines
  return { ok: true };
}

// ───────────────────────────── Passwords (admin) ─────────────────────────────

/** Set a new password for a user directly (no email needed). Logs them out everywhere. */
export async function setUserPassword(input: { id: string; password: string }): Promise<ActionResult> {
  const me = await requireUser("manage_users");
  const parsed = z.object({ id: idSchema, password: passwordSchema }).safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const { id, password } = parsed.data;

  await dbConnect();
  const user = await User.findByIdAndUpdate(
    id,
    { $set: { passwordHash: await hashPassword(password) }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  )
    .select("role sessionVersion")
    .lean();
  if (!user) return fail("That user no longer exists.");
  await PasswordResetToken.deleteMany({ user: id });
  // Changing your own password: stay logged in on this device.
  if (id === me.id) await createSession({ id, role: user.role, sessionVersion: user.sessionVersion ?? 0 }, true);
  return { ok: true };
}

/** Email a user a link to choose a new password (their current password keeps working until then). */
export async function sendUserPasswordReset(id: string): Promise<ActionResult<{ email: string }>> {
  const me = await requireUser("manage_users");
  if (!idSchema.safeParse(id).success) return fail("Unknown user.");
  await dbConnect();
  const limit = await rateLimit(`adminreset:${me.id}`, 20, 60 * 60);
  if (!limit.ok) return fail("Too many reset emails sent. Please try again later.");
  const user = await User.findById(id).select("name email").lean();
  if (!user) return fail("That user no longer exists.");
  try {
    await mailReset(user, await createResetLink(user._id, RESET_LINK_TTL));
  } catch (err) {
    console.error("Admin reset email failed:", err);
    return fail("The email could not be sent. Use “Set new password” instead.");
  }
  return { ok: true, email: user.email };
}

// ───────────────────────────── Delete ─────────────────────────────

const deleteSchema = z.object({
  ids: z.array(idSchema).min(1).max(100),
  /** "reassign" gives their posts to `reassignTo`; "trash" moves their posts to the Trash. */
  content: z.enum(["reassign", "trash"]),
  reassignTo: z.string().optional(),
});

export async function deleteUsers(input: z.input<typeof deleteSchema>): Promise<ActionResult<{ deleted: number }>> {
  const me = await requireUser("manage_users");
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const ids = [...new Set(parsed.data.ids)];
  const { content, reassignTo } = parsed.data;

  if (ids.includes(me.id)) return fail("You can't delete your own account.");
  await dbConnect();

  const remainingAdmins = await User.countDocuments({ role: "administrator", _id: { $nin: ids } });
  if (remainingAdmins === 0) return fail("At least one administrator must remain.");

  if (content === "reassign") {
    if (!reassignTo || !Types.ObjectId.isValid(reassignTo) || ids.includes(reassignTo)) {
      return fail("Choose who should get their posts.");
    }
    if (!(await User.exists({ _id: reassignTo }))) return fail("The user chosen to get the posts no longer exists.");
    await Post.updateMany({ author: { $in: ids } }, { $set: { author: reassignTo } });
  } else {
    await Post.updateMany({ author: { $in: ids }, status: { $ne: "trash" } }, { $set: { status: "trash" } });
  }

  await PasswordResetToken.deleteMany({ user: { $in: ids } });
  const res = await User.deleteMany({ _id: { $in: ids } });
  refresh();
  revalidatePath("/admin/posts");
  revalidatePublicContent();
  return { ok: true, deleted: res.deletedCount };
}

// ───────────────────────────── Bulk role change ─────────────────────────────

export async function changeRoles(input: {
  ids: string[];
  role: UserRole;
}): Promise<ActionResult<{ changed: number; skippedSelf: boolean }>> {
  const me = await requireUser("manage_users");
  const parsed = z.object({ ids: z.array(idSchema).min(1).max(100), role: roleSchema }).safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const skippedSelf = parsed.data.ids.includes(me.id);
  const ids = parsed.data.ids.filter((id) => id !== me.id);
  if (!ids.length) return fail("You can't change your own role.");

  await dbConnect();
  if (parsed.data.role !== "administrator") {
    const remaining = await User.countDocuments({ role: "administrator", _id: { $nin: ids } });
    if (remaining === 0) return fail("At least one administrator must remain.");
  }
  const res = await User.updateMany({ _id: { $in: ids } }, { $set: { role: parsed.data.role } });
  refresh();
  return { ok: true, changed: res.modifiedCount, skippedSelf };
}

// ───────────────────────────── Own profile ─────────────────────────────

const profileSchema = z.object({ name: nameSchema, email: emailSchema, avatarUrl: avatarSchema });

export async function updateProfile(input: z.input<typeof profileSchema>): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;
  await dbConnect();
  if (await emailTaken(d.email, me.id)) return fail("That email address is already used by another user.");
  await User.updateOne({ _id: me.id }, { $set: { name: plainText(d.name), email: d.email, avatarUrl: d.avatarUrl } });
  refresh();
  revalidatePublicContent();
  return { ok: true };
}

/** Change your own password: needs the current one. Other devices are logged out; this one stays in. */
export async function changeOwnPassword(input: { current: string; password: string }): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password.").max(1000), password: passwordSchema })
    .safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  await dbConnect();
  const limit = await rateLimit(`chpw:${me.id}`, 10, 15 * 60);
  if (!limit.ok) return fail("Too many attempts. Please try again later.");

  const user = await User.findById(me.id).select("+passwordHash").lean();
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash))) {
    return fail("Your current password is not correct.");
  }
  const updated = await User.findByIdAndUpdate(
    me.id,
    { $set: { passwordHash: await hashPassword(parsed.data.password) }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  )
    .select("role sessionVersion")
    .lean();
  await PasswordResetToken.deleteMany({ user: me.id });
  if (updated)
    await createSession({ id: me.id, role: updated.role, sessionVersion: updated.sessionVersion ?? 0 }, true);
  return { ok: true };
}
