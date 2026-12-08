import type { FeaturedImage, PostEditData, PostVisibility } from "@/lib/posts/types";

/** Everything the editor form holds. */
export type EditorState = {
  title: string;
  slug: string;
  slugTouched: boolean;
  content: string;
  excerpt: string;
  featuredImage: FeaturedImage | null;
  status: "draft" | "pending" | "publish";
  visibility: PostVisibility;
  publishedAt: string | null;
  categories: string[];
  tags: string[];
  seo: { metaTitle: string; metaDescription: string };
  isFeatured: boolean;
  isBreaking: boolean;
};

export function initialState(post: PostEditData | null): EditorState {
  if (!post) {
    return {
      title: "",
      slug: "",
      slugTouched: false,
      content: "",
      excerpt: "",
      featuredImage: null,
      status: "draft",
      visibility: "public",
      publishedAt: null,
      categories: [],
      tags: [],
      seo: { metaTitle: "", metaDescription: "" },
      isFeatured: false,
      isBreaking: false,
    };
  }
  return {
    title: post.title === "(no title)" ? "" : post.title,
    slug: post.slug,
    slugTouched: true,
    content: post.content,
    excerpt: post.excerpt,
    featuredImage: post.featuredImage,
    status: post.status === "trash" ? "draft" : post.status,
    visibility: post.visibility,
    publishedAt: post.publishedAt,
    categories: post.categories,
    tags: post.tags,
    seo: post.seo,
    isFeatured: post.isFeatured,
    isBreaking: post.isBreaking,
  };
}

/** Snapshot used to detect unsaved changes (ignores UI-only fields). */
export function snapshot(s: EditorState): string {
  const { slugTouched: _ignored, ...rest } = s;
  void _ignored;
  return JSON.stringify(rest);
}

/** Plain text from editor HTML (for empty checks and SEO previews). */
export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
