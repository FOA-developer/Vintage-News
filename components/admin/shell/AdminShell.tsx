"use client";

import { useCallback, useMemo, useState } from "react";
import { MENU_FOLD_COOKIE, menuForRole } from "@/lib/admin/menu";
import type { SessionUser } from "@/lib/auth/session";
import { BottomNav } from "./BottomNav";
import { MobileDrawer } from "./MobileDrawer";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

type Props = { user: SessionUser; initialFolded: boolean; children: React.ReactNode };

/** The admin frame: top bar, side menu (desktop), drawer + bottom bar (phone). */
export function AdminShell({ user, initialFolded, children }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [folded, setFolded] = useState(initialFolded);
  const menu = useMemo(() => menuForRole(user.role), [user.role]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggleFold = useCallback(() => {
    setFolded((prev) => {
      const next = !prev;
      document.cookie = `${MENU_FOLD_COOKIE}=${next ? 1 : 0}; path=/admin; max-age=31536000; samesite=lax`;
      return next;
    });
  }, []);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-white px-4 py-2 font-semibold text-ink shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>
      <TopBar user={user} drawerOpen={drawerOpen} onOpenDrawer={openDrawer} />
      <div className="flex">
        <Sidebar menu={menu} folded={folded} onToggleFold={toggleFold} />
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pt-4 pb-28 outline-none sm:px-6 md:pb-12 lg:px-8 lg:pt-5"
        >
          {children}
        </main>
      </div>
      <MobileDrawer open={drawerOpen} onClose={closeDrawer} menu={menu} user={user} />
      <BottomNav user={user} onOpenMenu={openDrawer} />
    </>
  );
}
