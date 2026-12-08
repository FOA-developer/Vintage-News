import "server-only";
import { Types, type QueryFilter } from "mongoose";
import { dbConnect } from "@/lib/db";
import { escapeRegex } from "@/lib/regex";
import { DEFAULT_PAGE_SLUGS, getDefaultPage } from "@/lib/public/default-pages";
import { Page, type PageDoc } from "@/models";
import { PAGES_PER_PAGE, type PageEditData, type PageRow, type PageView } from "./types";

export async function listPages(params: { view: PageView; s?: string; page?: number }) {
  await dbConnect();
  const filter: QueryFilter<PageDoc> = params.view === "all" ? { status: { $ne: "trash" } } : { status: params.view };
  const s = (params.s ?? "").trim().slice(0, 100);
  if (s) filter.title = new RegExp(escapeRegex(s), "i");

  const [statusRows, total] = await Promise.all([
    Page.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Page.countDocuments(filter),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGES_PER_PAGE));
  const page = Math.min(Math.max(1, Math.floor(Number(params.page)) || 1), totalPages);

  const docs = await Page.find(filter)
    .select("title slug status author createdAt updatedAt")
    .populate<{ author: { name: string } | null }>("author", "name")
    .sort({ title: 1, _id: 1 })
    .collation({ locale: "en", strength: 2 })
    .skip((page - 1) * PAGES_PER_PAGE)
    .limit(PAGES_PER_PAGE)
    .lean();

  const counts = { publish: 0, draft: 0, trash: 0 };
  for (const r of statusRows) if (r._id in counts) counts[r._id as keyof typeof counts] = r.n;

  // Built-in pages (About Us) that haven't been customised yet.
  const existing = await Page.find({ slug: { $in: DEFAULT_PAGE_SLUGS } })
    .select("slug")
    .lean();
  const builtIn = DEFAULT_PAGE_SLUGS.filter((slug) => !existing.some((p) => p.slug === slug)).map((slug) => ({
    slug,
    title: getDefaultPage(slug)!.title,
  }));

  const items: PageRow[] = docs.map((d) => ({
    id: String(d._id),
    title: d.title,
    slug: d.slug,
    status: d.status,
    author: d.author?.name ?? "",
    createdAt: new Date(d.createdAt).toISOString(),
    updatedAt: new Date(d.updatedAt).toISOString(),
  }));

  return {
    items,
    total,
    totalPages,
    page,
    s,
    counts: { all: counts.publish + counts.draft, ...counts },
    builtIn,
  };
}

export async function getPageForEdit(id: string): Promise<PageEditData | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  await dbConnect();
  const d = await Page.findById(id).select("title slug content status seo updatedAt").lean();
  if (!d) return null;
  return {
    id: String(d._id),
    title: d.title,
    slug: d.slug,
    content: d.content ?? "",
    status: d.status,
    seo: { metaTitle: d.seo?.metaTitle ?? "", metaDescription: d.seo?.metaDescription ?? "" },
    updatedAt: new Date(d.updatedAt).toISOString(),
  };
}
