import "server-only";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { can } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";
import { canEditPost } from "@/lib/posts/permissions";
import { getStatusCounts } from "@/lib/posts/queries";
import { Category, Page, Post, Tag } from "@/models";

export type ActivityItem = { id: string; title: string; slug: string; date: string; canEdit: boolean };
export type DraftItem = { id: string; title: string; date: string; snippet: string };

export type DashboardData = {
  glance: {
    published: number;
    scheduled: number;
    drafts: number;
    pending: number;
    pages: number | null;
    categories: number;
    tags: number;
  };
  /** Authors only count their own posts. */
  ownPostsOnly: boolean;
  publishingSoon: ActivityItem[];
  recentlyPublished: ActivityItem[];
  recentDrafts: DraftItem[];
  now: string;
};

const snippetOf = (html: string) => {
  const words = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    // Decode entities so React shows "<b>" rather than "&lt;b&gt;" (React escapes it again for display).
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ");
  return words.slice(0, 12).join(" ") + (words.length > 12 ? "…" : "");
};

export async function getDashboardData(user: SessionUser): Promise<DashboardData> {
  await dbConnect();
  const now = new Date();
  const fields = "title slug author status publishedAt";
  type Row = {
    _id: Types.ObjectId;
    title: string;
    slug: string;
    author: Types.ObjectId;
    status: "publish";
    publishedAt: Date;
  };

  const [counts, pages, categories, tags, soon, recent, drafts] = await Promise.all([
    getStatusCounts(user),
    can(user.role, "edit_pages") ? Page.countDocuments({ status: { $ne: "trash" } }) : Promise.resolve(null),
    Category.estimatedDocumentCount(),
    Tag.estimatedDocumentCount(),
    Post.find({ status: "publish", publishedAt: { $gt: now } })
      .select(fields)
      .sort({ publishedAt: 1 })
      .limit(5)
      .lean<Row[]>(),
    Post.find({ status: "publish", publishedAt: { $lte: now } })
      .select(fields)
      .sort({ publishedAt: -1 })
      .limit(8)
      .lean<Row[]>(),
    Post.find({ author: new Types.ObjectId(user.id), status: "draft" })
      .select("title content updatedAt")
      .sort({ updatedAt: -1 })
      .limit(3)
      .lean<{ _id: Types.ObjectId; title: string; content: string; updatedAt: Date }[]>(),
  ]);

  const toItem = (p: Row): ActivityItem => ({
    id: String(p._id),
    title: p.title,
    slug: p.slug,
    date: p.publishedAt.toISOString(),
    canEdit: canEditPost(user, { author: String(p.author), status: p.status }),
  });

  return {
    glance: {
      published: counts.publish,
      scheduled: counts.future,
      drafts: counts.draft,
      pending: counts.pending,
      pages,
      categories,
      tags,
    },
    ownPostsOnly: !can(user.role, "edit_others_posts"),
    publishingSoon: soon.map(toItem),
    recentlyPublished: recent.map(toItem),
    recentDrafts: drafts.map((d) => ({
      id: String(d._id),
      title: d.title,
      date: d.updatedAt.toISOString(),
      snippet: snippetOf(d.content ?? ""),
    })),
    now: now.toISOString(),
  };
}
