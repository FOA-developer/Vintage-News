import "server-only";
import { unstable_cache } from "next/cache";
import { Types, type QueryFilter } from "mongoose";
import { dbConnect } from "@/lib/db";
import { getSettings } from "@/lib/settings/get";
import { siteConfig } from "@/lib/site";
import { Category, Page, Post, Tag, type PostDoc } from "@/models";
import { CONTENT_REVALIDATE, CONTENT_TAG } from "./cache";
import type { ArchivePage, ArticleData, HomeData, NavCategory, PostCard, StaticPage } from "./types";

/*
 * Everything the public site reads. Results are cached (unstable_cache) for CONTENT_REVALIDATE seconds
 * and dropped straight away when content changes (revalidatePublicContent).
 */
const cached = <A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string) =>
  unstable_cache(fn, [key], { tags: [CONTENT_TAG], revalidate: CONTENT_REVALIDATE });

export const PER_PAGE = 15;

/** Live, public posts only. */
const live = (): QueryFilter<PostDoc> => ({
  status: "publish",
  visibility: "public",
  publishedAt: { $lte: new Date() },
});

const CARD_FIELDS = "title slug excerpt content featuredImage publishedAt categories author isBreaking";

type CardDoc = {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featuredImage?: { url?: string; alt?: string };
  publishedAt: Date;
  categories: { name: string; slug: string }[];
  author: { name: string } | null;
  isBreaking?: boolean;
};

export function textSnippet(html: string, max = 180): string {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

function toCard(p: CardDoc): PostCard {
  return {
    id: String(p._id),
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt?.trim() || textSnippet(p.content ?? ""),
    image: p.featuredImage?.url ? { url: p.featuredImage.url, alt: p.featuredImage.alt || p.title } : null,
    publishedAt: new Date(p.publishedAt).toISOString(),
    category: p.categories?.[0] ? { name: p.categories[0].name, slug: p.categories[0].slug } : null,
    author: p.author?.name ?? siteConfig.name,
    isBreaking: !!p.isBreaking,
  };
}

async function findCards(filter: QueryFilter<PostDoc>, limit: number, skip = 0): Promise<PostCard[]> {
  const docs = await Post.find(filter)
    .select(CARD_FIELDS)
    .sort({ publishedAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .populate("categories", "name slug")
    .populate("author", "name")
    .lean<CardDoc[]>();
  return docs.map(toCard);
}

// ───────────────────────────── navigation ─────────────────────────────

/** Main menu + "More" menu, following Settings → Menu. */
export const getNavigation = cached(async (): Promise<{ main: NavCategory[]; more: NavCategory[] }> => {
  await dbConnect();
  const { mainNav } = (await getSettings()).reading;
  const cats = await Category.find({ parent: null }).select("name slug").sort({ name: 1 }).lean();
  const bySlug = new Map(cats.map((c) => [c.slug, { name: c.name, slug: c.slug }]));
  const main = mainNav.map((s) => bySlug.get(s)).filter((c): c is NavCategory => !!c);
  const more = cats.filter((c) => !mainNav.includes(c.slug)).map((c) => ({ name: c.name, slug: c.slug }));
  return { main, more };
}, "nav");

export const getBreakingNews = cached(async (): Promise<PostCard[]> => {
  await dbConnect();
  return findCards(
    { ...live(), isBreaking: true, publishedAt: { $lte: new Date(), $gte: new Date(Date.now() - 3 * 86_400_000) } },
    5,
  );
}, "breaking");

export const getLatest = cached(async (limit: number = 8): Promise<PostCard[]> => {
  await dbConnect();
  return findCards(live(), limit);
}, "latest");

// ───────────────────────────── homepage ─────────────────────────────

export const getHomeData = cached(async (): Promise<HomeData> => {
  await dbConnect();
  // Lead: the newest featured story (falls back to the newest story).
  const [featured, latest] = await Promise.all([findCards({ ...live(), isFeatured: true }, 5), findCards(live(), 14)]);
  const lead = featured[0] ?? latest[0] ?? null;
  const used = new Set(lead ? [lead.id] : []);
  const topStories: PostCard[] = [];
  for (const p of [...featured.slice(1), ...latest]) {
    if (topStories.length >= 4) break;
    if (!used.has(p.id)) {
      topStories.push(p);
      used.add(p.id);
    }
  }

  const { homeSections } = (await getSettings()).reading;
  const cats = await Category.find({ slug: { $in: homeSections } })
    .select("name slug description")
    .lean();
  const sections = (
    await Promise.all(
      homeSections.map(async (slug) => {
        const c = cats.find((x) => x.slug === slug);
        if (!c) return null;
        const ids = await withDescendants(c._id);
        const posts = await findCards({ ...live(), categories: { $in: ids } }, 5);
        return posts.length ? { name: c.name, slug: c.slug, description: c.description ?? "", posts } : null;
      }),
    )
  ).filter((s): s is NonNullable<typeof s> => !!s);

  return { lead, topStories, latest: latest.slice(0, 10), sections };
}, "home");

// ───────────────────────────── article ─────────────────────────────

type ArticleDoc = CardDoc & {
  content: string;
  updatedAt: Date;
  tags: { name: string; slug: string }[];
  seo?: { metaTitle?: string; metaDescription?: string };
};

export const getArticle = cached(async (slug: string): Promise<ArticleData | null> => {
  await dbConnect();
  const p = await Post.findOne({ ...live(), slug: String(slug).toLowerCase() })
    .select(`${CARD_FIELDS} tags seo updatedAt`)
    .populate("categories", "name slug")
    .populate("tags", "name slug")
    .populate("author", "name")
    .lean<ArticleDoc>();
  if (!p) return null;
  return {
    id: String(p._id),
    title: p.title,
    slug: p.slug,
    content: p.content ?? "",
    excerpt: p.excerpt?.trim() ?? "",
    image: p.featuredImage?.url ? { url: p.featuredImage.url, alt: p.featuredImage.alt || "" } : null,
    publishedAt: new Date(p.publishedAt).toISOString(),
    updatedAt: new Date(p.updatedAt).toISOString(),
    author: p.author?.name ?? siteConfig.name,
    categories: (p.categories ?? []).map((c) => ({ name: c.name, slug: c.slug })),
    tags: (p.tags ?? []).map((t) => ({ name: t.name, slug: t.slug })),
    seo: { metaTitle: p.seo?.metaTitle ?? "", metaDescription: p.seo?.metaDescription ?? "" },
    isBreaking: !!p.isBreaking,
  };
}, "article");

/** Stories from the same category (then the newest stories), excluding this one. */
export const getRelated = cached(async (postId: string, categorySlug: string | null): Promise<PostCard[]> => {
  await dbConnect();
  const exclude = { _id: { $ne: new Types.ObjectId(postId) } };
  let related: PostCard[] = [];
  if (categorySlug) {
    const cat = await Category.findOne({ slug: categorySlug }).select("_id").lean();
    if (cat) related = await findCards({ ...live(), ...exclude, categories: cat._id }, 4);
  }
  if (related.length < 4) {
    const more = await findCards(
      {
        ...live(),
        ...exclude,
        _id: { $nin: [new Types.ObjectId(postId), ...related.map((r) => new Types.ObjectId(r.id))] },
      },
      4 - related.length,
    );
    related = [...related, ...more];
  }
  return related;
}, "related");

// ───────────────────────────── archives & search ─────────────────────────────

/** A category and all its sub-categories (archive pages include child categories, like WordPress). */
async function withDescendants(id: Types.ObjectId): Promise<Types.ObjectId[]> {
  const all = await Category.find().select("parent").lean();
  const out = [id];
  for (let i = 0; i < out.length; i++) {
    for (const c of all)
      if (c.parent && String(c.parent) === String(out[i]) && !out.some((o) => String(o) === String(c._id)))
        out.push(c._id);
  }
  return out;
}

const clampPage = (page: number) => Math.max(1, Math.min(10_000, Math.floor(Number(page)) || 1));

export const getCategoryArchive = cached(async (slug: string, page: number): Promise<ArchivePage | null> => {
  await dbConnect();
  const cat = await Category.findOne({ slug: String(slug).toLowerCase() })
    .select("name slug description")
    .lean();
  if (!cat) return null;
  const filter = { ...live(), categories: { $in: await withDescendants(cat._id) } };
  const p = clampPage(page);
  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    findCards(filter, PER_PAGE, (p - 1) * PER_PAGE),
  ]);
  return {
    term: { name: cat.name, slug: cat.slug, description: cat.description ?? "" },
    posts,
    total,
    page: p,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}, "category-archive");

export const getTagArchive = cached(async (slug: string, page: number): Promise<ArchivePage | null> => {
  await dbConnect();
  const tag = await Tag.findOne({ slug: String(slug).toLowerCase() })
    .select("name slug description")
    .lean();
  if (!tag) return null;
  const filter = { ...live(), tags: tag._id };
  const p = clampPage(page);
  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    findCards(filter, PER_PAGE, (p - 1) * PER_PAGE),
  ]);
  return {
    term: { name: tag.name, slug: tag.slug, description: tag.description ?? "" },
    posts,
    total,
    page: p,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}, "tag-archive");

export const searchPosts = cached(
  async (q: string, page: number): Promise<{ posts: PostCard[]; total: number; page: number; totalPages: number }> => {
    await dbConnect();
    const query = String(q).trim().slice(0, 100);
    const p = clampPage(page);
    if (!query) return { posts: [], total: 0, page: 1, totalPages: 1 };
    const filter = { ...live(), $text: { $search: query } };
    const [total, posts] = await Promise.all([
      Post.countDocuments(filter),
      findCards(filter, PER_PAGE, (p - 1) * PER_PAGE),
    ]);
    return { posts, total, page: p, totalPages: Math.max(1, Math.ceil(total / PER_PAGE)) };
  },
  "search",
);

// ───────────────────────────── static pages & sitemap ─────────────────────────────

export const getStaticPage = cached(async (slug: string): Promise<StaticPage | null> => {
  await dbConnect();
  const page = await Page.findOne({ slug: String(slug).toLowerCase(), status: "publish" })
    .select("title slug content seo updatedAt")
    .lean();
  return page
    ? {
        title: page.title,
        slug: page.slug,
        content: page.content ?? "",
        updatedAt: new Date(page.updatedAt).toISOString(),
        seo: { metaTitle: page.seo?.metaTitle ?? "", metaDescription: page.seo?.metaDescription ?? "" },
      }
    : null;
}, "static-page");

export const getSitemapEntries = cached(async () => {
  await dbConnect();
  const [posts, cats, tags, pages] = await Promise.all([
    Post.find(live()).select("slug updatedAt").sort({ publishedAt: -1 }).limit(45_000).lean(),
    Category.find().select("slug updatedAt").lean(),
    Tag.find().select("slug updatedAt").limit(2_000).lean(),
    Page.find({ status: "publish" }).select("slug updatedAt").lean(),
  ]);
  const iso = (d: unknown) => new Date((d as Date) ?? Date.now()).toISOString();
  return {
    posts: posts.map((p) => ({ slug: p.slug, updatedAt: iso(p.updatedAt) })),
    categories: cats.map((c) => ({ slug: c.slug, updatedAt: iso(c.updatedAt) })),
    tags: tags.map((t) => ({ slug: t.slug, updatedAt: iso(t.updatedAt) })),
    pages: pages.map((p) => ({ slug: p.slug, updatedAt: iso(p.updatedAt) })),
  };
}, "sitemap");
