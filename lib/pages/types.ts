/** Pages (About Us etc.): shapes shared by server code and client components. */

export type PageStatus = "publish" | "draft" | "trash";
export type PageView = "all" | PageStatus;
export const PAGE_VIEWS: PageView[] = ["all", "publish", "draft", "trash"];
export const PAGES_PER_PAGE = 20;

export type PageRow = {
  id: string;
  title: string;
  slug: string;
  status: PageStatus;
  author: string;
  updatedAt: string;
  createdAt: string;
};

export type PageEditData = {
  id: string | null;
  title: string;
  slug: string;
  content: string;
  status: PageStatus;
  seo: { metaTitle: string; metaDescription: string };
  updatedAt: string | null;
};

export type SavedPage = { id: string; slug: string; status: PageStatus; updatedAt: string };
