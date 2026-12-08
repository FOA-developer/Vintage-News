import { can, type Capability, type UserRole } from "@/lib/auth/roles";

export const MENU_FOLD_COOKIE = "vnn_menu_folded";

export type IconName = "dashboard" | "posts" | "media" | "pages" | "comments" | "seo" | "users" | "profile" | "settings";

export type MenuChild = { label: string; href: string; capability?: Capability };
export type MenuItem = {
  label: string;
  href: string;
  icon: IconName;
  capability?: Capability;
  children?: MenuChild[];
  separatorBefore?: boolean;
};

/** The admin side menu (same order as WordPress). */
const MENU: MenuItem[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  {
    label: "Posts",
    href: "/admin/posts",
    icon: "posts",
    capability: "edit_posts",
    separatorBefore: true,
    children: [
      { label: "All Posts", href: "/admin/posts" },
      { label: "Add Post", href: "/admin/posts/new" },
      { label: "Categories", href: "/admin/categories", capability: "manage_categories" },
      { label: "Tags", href: "/admin/tags", capability: "manage_categories" },
    ],
  },
  {
    label: "Media",
    href: "/admin/media",
    icon: "media",
    capability: "upload_files",
    children: [
      { label: "Library", href: "/admin/media" },
      { label: "Add Media File", href: "/admin/media/new" },
    ],
  },
  {
    label: "Pages",
    href: "/admin/pages",
    icon: "pages",
    capability: "edit_pages",
    children: [
      { label: "All Pages", href: "/admin/pages" },
      { label: "Add Page", href: "/admin/pages/new" },
    ],
  },
  { label: "Comments", href: "/admin/comments", icon: "comments", capability: "moderate_comments" },
  { label: "SEO", href: "/admin/seo", icon: "seo", capability: "manage_options", separatorBefore: true },
  {
    label: "Users",
    href: "/admin/users",
    icon: "users",
    capability: "manage_users",
    children: [
      { label: "All Users", href: "/admin/users" },
      { label: "Add User", href: "/admin/users/new" },
      { label: "Profile", href: "/admin/profile" },
    ],
  },
  { label: "Settings", href: "/admin/settings", icon: "settings", capability: "manage_options" },
];

/** Menu filtered for a role. Like WordPress, users who can't manage users get a "Profile" item instead. */
export function menuForRole(role: UserRole): MenuItem[] {
  const items: MenuItem[] = [];
  for (const item of MENU) {
    if (item.capability && !can(role, item.capability)) {
      if (item.href === "/admin/users") {
        items.push({ label: "Profile", href: "/admin/profile", icon: "profile", separatorBefore: !items.some((i) => i.icon === "seo") });
      }
      continue;
    }
    const children = item.children?.filter((c) => !c.capability || can(role, c.capability));
    items.push({ ...item, children });
  }
  return items;
}

/** "+ New" menu in the top bar. */
export const NEW_ITEMS: { label: string; href: string; capability: Capability; icon: IconName }[] = [
  { label: "Post", href: "/admin/posts/new", capability: "edit_posts", icon: "posts" },
  { label: "Media", href: "/admin/media/new", capability: "upload_files", icon: "media" },
  { label: "Page", href: "/admin/pages/new", capability: "edit_pages", icon: "pages" },
  { label: "User", href: "/admin/users/new", capability: "manage_users", icon: "users" },
];

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/**
 * Which menu entries are active for a URL: the most specific (longest) matching link wins,
 * so /admin/posts/new highlights "Add Post", and /admin/posts/123/edit highlights "All Posts".
 */
export function findActive(menu: MenuItem[], pathname: string): { parent?: string; child?: string } {
  let best: { parent: string; child: string; len: number } | undefined;
  for (const item of menu) {
    const links = [item.href, ...(item.children?.map((c) => c.href) ?? [])];
    for (const href of links) {
      if (matches(pathname, href) && (!best || href.length > best.len)) {
        best = { parent: item.href, child: href, len: href.length };
      }
    }
  }
  return best ? { parent: best.parent, child: best.child } : {};
}
