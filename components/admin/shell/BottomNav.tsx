"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Image as ImageIcon, LayoutDashboard, Menu, Newspaper, Plus } from "lucide-react";
import { can } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";

/**
 * Phone-only quick bar: the most-used screens one tap away, with a big "New Post" button.
 * (Not in WordPress; added so the client never has to hunt through the menu on her phone.)
 */
export function BottomNav({ user, onOpenMenu }: { user: SessionUser; onOpenMenu: () => void }) {
  const pathname = usePathname();
  // The post/page editors and the Settings/SEO screens have their own sticky Save bar on phones.
  if (/^\/admin\/(posts|pages)\/(new|[^/]+\/edit)$/.test(pathname)) return null;
  if (pathname === "/admin/settings" || pathname === "/admin/seo") return null;
  const isDashboard = pathname === "/admin";
  const isPosts = pathname.startsWith("/admin/posts") && pathname !== "/admin/posts/new";
  const isMedia = pathname.startsWith("/admin/media");
  const showMedia = can(user.role, "upload_files");

  const tab = (active: boolean) =>
    `flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
      active ? "text-brand-green" : "text-zinc-500 active:text-ink"
    }`;

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-admin-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className={`grid h-16 ${showMedia ? "grid-cols-5" : "grid-cols-4"}`}>
        <li>
          <Link href="/admin" className={tab(isDashboard)} aria-current={isDashboard ? "page" : undefined}>
            <LayoutDashboard className="size-[22px]" strokeWidth={isDashboard ? 2.25 : 1.75} />
            Dashboard
          </Link>
        </li>
        <li>
          <Link href="/admin/posts" className={tab(isPosts)} aria-current={isPosts ? "page" : undefined}>
            <Newspaper className="size-[22px]" strokeWidth={isPosts ? 2.25 : 1.75} />
            Posts
          </Link>
        </li>
        <li className="flex items-start justify-center">
          <Link
            href="/admin/posts/new"
            className="-mt-4 flex flex-col items-center gap-1 text-[11px] font-semibold text-brand-green"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-green text-white shadow-lg ring-4 shadow-brand-green/30 ring-white active:scale-95">
              <Plus className="size-6" strokeWidth={2.5} />
            </span>
            New Post
          </Link>
        </li>
        {showMedia && (
          <li>
            <Link href="/admin/media" className={tab(isMedia)} aria-current={isMedia ? "page" : undefined}>
              <ImageIcon className="size-[22px]" strokeWidth={isMedia ? 2.25 : 1.75} />
              Media
            </Link>
          </li>
        )}
        <li>
          <button type="button" onClick={onOpenMenu} className={`${tab(false)} w-full`} aria-controls="admin-drawer">
            <Menu className="size-[22px]" strokeWidth={1.75} />
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}
