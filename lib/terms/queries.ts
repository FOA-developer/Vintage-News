import "server-only";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { getCategoryOptions } from "@/lib/posts/queries";
import { Category, Post, Tag } from "@/models";
import type { TermEditData, TermKind, TermListResult, TermOrderBy, TermRow } from "./types";

export const TERM_MAX_PER_PAGE = 100;

export type TermListParams = {
  search?: string;
  orderby?: TermOrderBy;
  order?: "asc" | "desc";
  page: number;
  perPage: number;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Number of (non-trashed) posts per term. */
async function countPosts(kind: TermKind, ids?: Types.ObjectId[]): Promise<Map<string, number>> {
  const field = kind === "category" ? "categories" : "tags";
  const match: Record<string, unknown> = { status: { $ne: "trash" } };
  if (ids) match[field] = { $in: ids };
  const rows = await Post.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: match },
    { $unwind: `$${field}` },
    ...(ids ? [{ $match: { [field]: { $in: ids } } }] : []),
    { $group: { _id: `$${field}`, n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

const paginate = <T>(rows: T[], page: number, perPage: number) => rows.slice((page - 1) * perPage, page * perPage);

export async function listTerms(kind: TermKind, p: TermListParams): Promise<TermListResult> {
  await dbConnect();
  const search = p.search?.trim().toLowerCase();

  if (kind === "category") {
    // Categories are few: load them all so the tree order (parents, then indented children) works.
    const [options, docs, counts] = await Promise.all([
      getCategoryOptions(),
      Category.find().select("description").lean(),
      countPosts("category"),
    ]);
    const desc = new Map(docs.map((d) => [String(d._id), d.description ?? ""]));
    let rows: TermRow[] = options.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      description: desc.get(o.id) ?? "",
      parent: o.parent,
      depth: o.depth,
      count: counts.get(o.id) ?? 0,
    }));
    if (search) {
      rows = rows
        .filter(
          (r) =>
            r.name.toLowerCase().includes(search) ||
            r.slug.includes(search) ||
            r.description.toLowerCase().includes(search),
        )
        .map((r) => ({ ...r, depth: 0 }));
    }
    if (p.orderby) {
      const dir = p.order === "desc" ? -1 : 1;
      const key = p.orderby;
      rows = [...rows]
        .map((r) => ({ ...r, depth: 0 }))
        .sort((a, b) => (key === "count" ? a.count - b.count : a[key].localeCompare(b[key])) * dir);
    }
    return {
      items: paginate(rows, p.page, p.perPage),
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / p.perPage)),
    };
  }

  // Tags can run into thousands: filter, sort and paginate in the database.
  const filter = search
    ? { $or: [{ name: { $regex: escapeRegex(search), $options: "i" } }, { slug: { $regex: escapeRegex(search) } }] }
    : {};
  const dir = p.order === "desc" ? -1 : 1;

  if (p.orderby === "count") {
    // Sort every matching tag by usage (tags only hold ids/names, so this stays light).
    const [all, counts] = await Promise.all([
      Tag.find(filter).select("name slug description").lean(),
      countPosts("tag"),
    ]);
    const rows = all
      .map((t) => ({
        id: String(t._id),
        name: t.name,
        slug: t.slug,
        description: t.description ?? "",
        parent: null,
        depth: 0,
        count: counts.get(String(t._id)) ?? 0,
      }))
      .sort((a, b) => (a.count - b.count || a.name.localeCompare(b.name)) * dir);
    return {
      items: paginate(rows, p.page, p.perPage),
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / p.perPage)),
    };
  }

  const sortField = p.orderby === "slug" ? "slug" : "name";
  const [total, docs] = await Promise.all([
    Tag.countDocuments(filter),
    Tag.find(filter)
      .select("name slug description")
      .collation({ locale: "en" })
      .sort({ [sortField]: dir, _id: 1 })
      .skip((p.page - 1) * p.perPage)
      .limit(p.perPage)
      .lean(),
  ]);
  const counts = await countPosts(
    "tag",
    docs.map((d) => d._id),
  );
  return {
    items: docs.map((t) => ({
      id: String(t._id),
      name: t.name,
      slug: t.slug,
      description: t.description ?? "",
      parent: null,
      depth: 0,
      count: counts.get(String(t._id)) ?? 0,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / p.perPage)),
  };
}

export async function getTermForEdit(kind: TermKind, id: string): Promise<TermEditData | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await dbConnect();
  const field = kind === "category" ? "categories" : "tags";
  const doc =
    kind === "category"
      ? await Category.findById(id).select("name slug description parent").lean()
      : await Tag.findById(id).select("name slug description").lean();
  if (!doc) return null;
  const count = await Post.countDocuments({ [field]: doc._id, status: { $ne: "trash" } });
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? "",
    parent: "parent" in doc && doc.parent ? String(doc.parent) : null,
    count,
  };
}
