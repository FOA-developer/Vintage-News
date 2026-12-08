export type TermKind = "category" | "tag";
export type TermOrderBy = "name" | "slug" | "count";

export type TermRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  parent: string | null;
  /** Indent level in the category tree (0 when the list is searched or sorted). */
  depth: number;
  count: number;
};

export type TermEditData = {
  id: string;
  name: string;
  slug: string;
  description: string;
  parent: string | null;
  count: number;
};

export type TermListResult = { items: TermRow[]; total: number; totalPages: number };

export const TERM_LABELS: Record<TermKind, { one: string; many: string; base: string; cap: string }> = {
  category: { one: "category", many: "categories", base: "/admin/categories", cap: "Category" },
  tag: { one: "tag", many: "tags", base: "/admin/tags", cap: "Tag" },
};

export const termsPerPageCookie = (kind: TermKind) => `vnn_${kind}_per_page`;

/** Public archive URL for a category or tag (pages arrive with the public site). */
export const termPath = (kind: TermKind, slug: string) => `/${kind}/${slug}`;
