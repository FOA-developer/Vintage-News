import "server-only";
import { Types, type QueryFilter } from "mongoose";
import { dbConnect } from "@/lib/db";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { escapeRegex } from "@/lib/regex";
import { Post, User, type UserDoc } from "@/models";
import { USERS_PER_PAGE, type UserEditData, type UserOption, type UserRow } from "./types";

export type UserListParams = { role?: string; s?: string; page?: number };

/** Posts per author (trash excluded), for the given users. */
async function postCounts(ids: Types.ObjectId[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const rows = await Post.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { author: { $in: ids }, status: { $ne: "trash" } } },
    { $group: { _id: "$author", n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/** Users screen: role counts, search (name or email), 20 per page, sorted by name. */
export async function listUsers(params: UserListParams) {
  await dbConnect();
  const role = USER_ROLES.includes(params.role as UserRole) ? (params.role as UserRole) : undefined;
  const s = (params.s ?? "").trim().slice(0, 100);

  const filter: QueryFilter<UserDoc> = {};
  if (role) filter.role = role;
  if (s) {
    const rx = new RegExp(escapeRegex(s), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [roleRows, total] = await Promise.all([
    User.aggregate<{ _id: UserRole; n: number }>([{ $group: { _id: "$role", n: { $sum: 1 } } }]),
    User.countDocuments(filter),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
  const page = Math.min(Math.max(1, Math.floor(Number(params.page)) || 1), totalPages);

  const docs = await User.find(filter)
    .select("name email role avatarUrl createdAt")
    .sort({ name: 1, _id: 1 })
    .collation({ locale: "en", strength: 2 })
    .skip((page - 1) * USERS_PER_PAGE)
    .limit(USERS_PER_PAGE)
    .lean();
  const counts = await postCounts(docs.map((d) => d._id));

  const roleCounts = Object.fromEntries(USER_ROLES.map((r) => [r, 0])) as Record<UserRole, number>;
  for (const r of roleRows) if (r._id in roleCounts) roleCounts[r._id] = r.n;

  const items: UserRow[] = docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    email: d.email,
    role: d.role,
    avatarUrl: d.avatarUrl ?? "",
    posts: counts.get(String(d._id)) ?? 0,
    createdAt: new Date(d.createdAt).toISOString(),
  }));

  return {
    items,
    total,
    totalPages,
    page,
    role: role ?? null,
    s,
    roleCounts,
    allCount: Object.values(roleCounts).reduce((a, b) => a + b, 0),
  };
}

export async function getUserForEdit(id: string): Promise<UserEditData | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await dbConnect();
  const d = await User.findById(id).select("name email role avatarUrl createdAt").lean();
  if (!d) return null;
  const counts = await postCounts([d._id]);
  return {
    id: String(d._id),
    name: d.name,
    email: d.email,
    role: d.role,
    avatarUrl: d.avatarUrl ?? "",
    posts: counts.get(String(d._id)) ?? 0,
    createdAt: new Date(d.createdAt).toISOString(),
  };
}

/** Everyone, for "attribute their posts to…" when deleting users. */
export async function userOptions(): Promise<UserOption[]> {
  await dbConnect();
  const docs = await User.find().select("name email").sort({ name: 1 }).limit(500).lean();
  return docs.map((d) => ({ id: String(d._id), name: d.name, email: d.email }));
}
