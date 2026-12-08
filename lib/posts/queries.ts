import "server-only";
import { Types, type QueryFilter } from "mongoose";
import { dbConnect } from "@/lib/db";
import { monthRange } from "@/lib/dates";
import { can } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";
import { canDeletePost, canEditPost } from "@/lib/posts/permissions";
import type { CategoryOption, ListView, PostEditData, PostListItem, TermRef } from "@/lib/posts/types";
import { Category, Post, Tag, type PostDoc } from "@/models";

export const LIST_VIEWS: ListView[] = ["all", "mine", "publish", "future", "draft", "pending", "trash"];
export const MAX_PER_PAGE = 100;

/** Authors only ever see their own posts in the admin. */
function scopeFor(user: SessionUser): QueryFilter<PostDoc> {
  return can(user.role, "edit_others_posts") ? {} : { author: new Types.ObjectId(user.id) };
}

function viewFilter(view: ListView, user: SessionUser): QueryFilter<PostDoc> {
  const now = new Date();
  switch (view) {
    case "mine":
      return { author: new Types.ObjectId(user.id), status: { $ne: "trash" } };
    case "publish":
      return { status: "publish", publishedAt: { $lte: now } };
    case "future":
      return { status: "publish", publishedAt: { $gt: now } };
    case "draft":
    case "pending":
    case "trash":
      return { status: view };
    default:
      return { status: { $ne: "trash" } };
  }
}

export type ListParams = {
  view: ListView;
  search?: string;
  category?: string;
  tag?: string;
  author?: string;
  month?: string; // "YYYY-MM"
  page: number;
  perPage: number;
};

export async function listPosts(user: SessionUser, params: ListParams) {
  await dbConnect();
  const filter: QueryFilter<PostDoc> = { ...scopeFor(user), ...viewFilter(params.view, user) };

  if (params.search) filter.$text = { $search: params.search };
  if (params.category && Types.ObjectId.isValid(params.category)) {
    filter.categories = new Types.ObjectId(params.category);
  }
  if (params.tag && Types.ObjectId.isValid(params.tag)) filter.tags = new Types.ObjectId(params.tag);
  // Filter by author (authors are already limited to their own posts by scopeFor).
  if (params.author && Types.ObjectId.isValid(params.author) && can(user.role, "edit_others_posts")) {
    filter.author = new Types.ObjectId(params.author);
  }
  // Published/scheduled views are dated by publish date; the others by creation date (like WordPress).
  const dateField = params.view === "publish" || params.view === "future" ? "publishedAt" : "createdAt";
  const range = params.month ? monthRange(params.month) : null;
  if (range) filter[dateField] = { ...(filter[dateField] as object), $gte: range.start, $lt: range.end };

  const sort: Record<string, 1 | -1> =
    params.view === "future" ? { publishedAt: 1 } : { [dateField]: -1, _id: -1 };

  const [total, docs] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .select("title slug status visibility isFeatured isBreaking author categories tags publishedAt createdAt updatedAt")
      .sort(sort)
      .skip((params.page - 1) * params.perPage)
      .limit(params.perPage)
      .populate<{ author: { _id: Types.ObjectId; name: string } | null }>("author", "name")
      .populate<{ categories: { _id: Types.ObjectId; name: string; slug: string }[] }>("categories", "name slug")
      .populate<{ tags: { _id: Types.ObjectId; name: string; slug: string }[] }>("tags", "name slug")
      .lean(),
  ]);

  const now = Date.now();
  const toTerm = (t: { _id: Types.ObjectId; name: string; slug: string }): TermRef => ({
    id: String(t._id),
    name: t.name,
    slug: t.slug,
  });

  const items: PostListItem[] = docs.map((d) => {
    const ref = { author: d.author ? String(d.author._id) : null, status: d.status };
    return {
      id: String(d._id),
      title: d.title,
      slug: d.slug,
      status: d.status,
      visibility: d.visibility ?? "public",
      isScheduled: d.status === "publish" && !!d.publishedAt && d.publishedAt.getTime() > now,
      isFeatured: !!d.isFeatured,
      isBreaking: !!d.isBreaking,
      author: d.author ? { id: String(d.author._id), name: d.author.name } : null,
      categories: (d.categories ?? []).filter(Boolean).map(toTerm),
      tags: (d.tags ?? []).filter(Boolean).map(toTerm),
      publishedAt: d.publishedAt ? d.publishedAt.toISOString() : null,
      createdAt: (d.createdAt as Date).toISOString(),
      updatedAt: (d.updatedAt as Date).toISOString(),
      canEdit: canEditPost(user, ref),
      canDelete: canDeletePost(user, ref),
    };
  });

  return { items, total, totalPages: Math.max(1, Math.ceil(total / params.perPage)) };
}

/** Counts for the status links: All (n) | Mine (n) | Published (n) | ... */
export async function getStatusCounts(user: SessionUser): Promise<Record<ListView, number>> {
  await dbConnect();
  const now = new Date();
  const scope = scopeFor(user);
  const [byStatus, future, mine] = await Promise.all([
    Post.aggregate<{ _id: string; n: number }>([{ $match: scope }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Post.countDocuments({ ...scope, status: "publish", publishedAt: { $gt: now } }),
    Post.countDocuments({ author: new Types.ObjectId(user.id), status: { $ne: "trash" } }),
  ]);
  const n = (s: string) => byStatus.find((b) => b._id === s)?.n ?? 0;
  return {
    all: n("publish") + n("draft") + n("pending"),
    mine,
    publish: n("publish") - future,
    future,
    draft: n("draft"),
    pending: n("pending"),
    trash: n("trash"),
  };
}

/** Months that have posts, newest first ("2026-12"), for the date filter. */
export async function getPostMonths(user: SessionUser): Promise<string[]> {
  await dbConnect();
  const rows = await Post.aggregate<{ _id: string }>([
    { $match: { ...scopeFor(user), status: { $ne: "trash" } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "+01:00" } } } },
    { $sort: { _id: -1 } },
    { $limit: 240 },
  ]);
  return rows.map((r) => r._id);
}

/** All categories as a flat list in tree order (parents first, children indented). */
export async function getCategoryOptions(): Promise<CategoryOption[]> {
  await dbConnect();
  const cats = await Category.find().select("name slug parent").sort({ name: 1 }).lean();
  const byParent = new Map<string, typeof cats>();
  for (const c of cats) {
    const key = c.parent ? String(c.parent) : "";
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  const out: CategoryOption[] = [];
  const seen = new Set<string>();
  const walk = (parent: string, depth: number) => {
    for (const c of byParent.get(parent) ?? []) {
      const id = String(c._id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name: c.name, slug: c.slug, parent: c.parent ? String(c.parent) : null, depth });
      walk(id, depth + 1);
    }
  };
  walk("", 0);
  // Orphans (parent deleted) go at the top level.
  for (const c of cats) {
    if (!seen.has(String(c._id))) out.push({ id: String(c._id), name: c.name, slug: c.slug, parent: null, depth: 0 });
  }
  return out;
}

/** Most used tags (for "Choose from the most used tags"). */
export async function getMostUsedTags(limit = 15): Promise<TermRef[]> {
  await dbConnect();
  const rows = await Post.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { status: { $ne: "trash" } } },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: limit },
  ]);
  const tags = await Tag.find({ _id: { $in: rows.map((r) => r._id) } }).select("name slug").lean();
  const byId = new Map(tags.map((t) => [String(t._id), t]));
  return rows
    .map((r) => byId.get(String(r._id)))
    .filter((t): t is NonNullable<typeof t> => !!t)
    .map((t) => ({ id: String(t._id), name: t.name, slug: t.slug }));
}

/** A post for the editor, or null if it doesn't exist / isn't editable by this user. */
export async function getPostForEdit(user: SessionUser, id: string): Promise<PostEditData | "forbidden" | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await dbConnect();
  const d = await Post.findById(id)
    .populate<{ author: { _id: Types.ObjectId; name: string } | null }>("author", "name")
    .populate<{ tags: { _id: Types.ObjectId; name: string }[] }>("tags", "name")
    .lean();
  if (!d) return null;
  if (!canEditPost(user, { author: d.author ? String(d.author._id) : null, status: d.status })) return "forbidden";

  const img = d.featuredImage;
  return {
    id: String(d._id),
    title: d.title,
    slug: d.slug,
    content: d.content ?? "",
    excerpt: d.excerpt ?? "",
    featuredImage: img?.url ? { url: img.url, publicId: img.publicId ?? "", alt: img.alt ?? "" } : null,
    status: d.status,
    visibility: d.visibility ?? "public",
    publishedAt: d.publishedAt ? d.publishedAt.toISOString() : null,
    categories: (d.categories ?? []).map(String),
    tags: (d.tags ?? []).filter(Boolean).map((t) => t.name),
    seo: { metaTitle: d.seo?.metaTitle ?? "", metaDescription: d.seo?.metaDescription ?? "" },
    isFeatured: !!d.isFeatured,
    isBreaking: !!d.isBreaking,
    updatedAt: (d.updatedAt as Date).toISOString(),
    authorName: d.author?.name ?? "",
  };
}
