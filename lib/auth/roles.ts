/**
 * Roles and capabilities (modelled on WordPress). Pure module: safe to import anywhere,
 * including proxy.ts and client components.
 */
export const USER_ROLES = ["administrator", "editor", "author"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CAPABILITIES = [
  "view_admin",
  "edit_posts", // create posts and edit their own
  "edit_others_posts",
  "publish_posts", // without it, "Publish" becomes "Submit for Review" (status: pending)
  "delete_posts", // trash their own posts
  "delete_others_posts",
  "manage_categories", // categories and tags
  "upload_files",
  "edit_pages",
  "moderate_comments",
  "manage_users",
  "manage_options", // settings and SEO screens
] as const;
export type Capability = (typeof CAPABILITIES)[number];

const ROLE_CAPABILITIES: Record<UserRole, readonly Capability[]> = {
  administrator: CAPABILITIES,
  editor: [
    "view_admin",
    "edit_posts",
    "edit_others_posts",
    "publish_posts",
    "delete_posts",
    "delete_others_posts",
    "manage_categories",
    "upload_files",
    "edit_pages",
    "moderate_comments",
  ],
  author: ["view_admin", "edit_posts", "delete_posts", "upload_files"],
};

export function can(role: UserRole, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role]?.includes(capability) ?? false;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  administrator: "Administrator",
  editor: "Editor",
  author: "Author",
};
