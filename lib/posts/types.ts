/** Shapes passed between the posts server code and client components (plain, serialisable). */
import type { PostStatus } from "@/models/Post";

export type { PostStatus };
export type PostVisibility = "public" | "private";
export type ListView = "all" | "mine" | "publish" | "future" | "draft" | "pending" | "trash";

export type TermRef = { id: string; name: string; slug: string };

export type PostListItem = {
  id: string;
  title: string;
  slug: string;
  status: PostStatus;
  visibility: PostVisibility;
  isScheduled: boolean;
  isFeatured: boolean;
  isBreaking: boolean;
  author: { id: string; name: string } | null;
  categories: TermRef[];
  tags: TermRef[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  canEdit: boolean;
  canDelete: boolean;
};

export type CategoryOption = { id: string; name: string; slug: string; parent: string | null; depth: number };

export type FeaturedImage = { url: string; publicId: string; alt: string };

export type PostEditData = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: FeaturedImage | null;
  status: PostStatus;
  visibility: PostVisibility;
  publishedAt: string | null;
  categories: string[];
  tags: string[];
  seo: { metaTitle: string; metaDescription: string };
  isFeatured: boolean;
  isBreaking: boolean;
  updatedAt: string;
  authorName: string;
};

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export type SavedPost = {
  id: string;
  slug: string;
  status: PostStatus;
  publishedAt: string | null;
  updatedAt: string;
  message: string;
};

export type MediaItem = { id: string; url: string; publicId: string; alt: string; width?: number; height?: number };

/** Cookie holding the "Number of items per page" Screen Option for the posts list. */
export const POSTS_PER_PAGE_COOKIE = "vnn_posts_per_page";
