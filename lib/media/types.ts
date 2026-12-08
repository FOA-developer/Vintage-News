/** Media library shapes shared by server code and client components. */

export const LIBRARY_PAGE_SIZE = 40;

export type LibraryItem = {
  id: string;
  url: string;
  publicId: string;
  alt: string;
  width?: number;
  height?: number;
  createdAt: string;
  uploadedBy: { id: string; name: string } | null;
  /** Editors and administrators can edit any image; authors only their own uploads. */
  canEdit: boolean;
};

export type MediaUsage = {
  /** Posts using the image as their featured image or inside the text (up to 10 listed). */
  posts: { id: string; title: string }[];
  total: number;
};
