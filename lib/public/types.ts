export type CardImage = { url: string; alt: string } | null;

/** A post as shown in lists, blocks and cards. */
export type PostCard = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  image: CardImage;
  publishedAt: string;
  category: { name: string; slug: string } | null;
  author: string;
  isBreaking: boolean;
};

export type NavCategory = { name: string; slug: string };

export type HomeSection = { name: string; slug: string; description: string; posts: PostCard[] };

export type HomeData = {
  lead: PostCard | null;
  topStories: PostCard[];
  latest: PostCard[];
  sections: HomeSection[];
};

export type ArticleData = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  image: CardImage;
  publishedAt: string;
  updatedAt: string;
  author: string;
  categories: NavCategory[];
  tags: NavCategory[];
  seo: { metaTitle: string; metaDescription: string };
  isBreaking: boolean;
};

export type ArchivePage = {
  term: { name: string; slug: string; description: string };
  posts: PostCard[];
  total: number;
  page: number;
  totalPages: number;
};

export type StaticPage = {
  title: string;
  slug: string;
  content: string;
  updatedAt: string;
  seo?: { metaTitle: string; metaDescription: string };
};
