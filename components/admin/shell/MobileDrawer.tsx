"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ExternalLink, LogOut, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { findActive, type MenuItem } from "@/lib/admin/menu";
import { logoutAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";
import { siteConfig } from "@/lib/site";
import { Avatar } from "./Avatar";
import { MENU_ICONS } from "./icons";

type Props = { open: boolean; onClose: () => void; menu: MenuItem[]; user: SessionUser };

/** Phone/tablet menu: slides in from the left. Big rows; tap the arrow to open a section. */
export function MobileDrawer({ open, onClose, menu, user }: Props) {
  const pathname = usePathname();
  const active = findActive(menu, pathname);
  // undefined = "the current section"; null = all closed; string = that section
  const [expanded, setExpanded] = useState<string | null | undefined>(undefined);
  const openSection = expanded === undefined ? active.parent : expanded;

  const close = () => {
    setExpanded(undefined);
    onClose();
  };

  // Escape closes; lock page scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <div className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div
        onClick={close}
        aria-hidden="true"
        className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        id="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        className={`absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col bg-admin-sidebar text-admin-sidebar-text shadow-2xl transition-transform duration-200 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 pr-1.5 pl-4">
          <span className="flex min-w-0 items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="truncate font-headline text-[15px] font-semibold text-white">{siteConfig.name}</span>
          </span>
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="inline-flex size-11 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="size-6" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Avatar name={user.name} url={user.avatarUrl} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="text-xs text-admin-sidebar-text/80">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>

        <ul className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-3">
          {menu.map((item) => {
            const Icon = MENU_ICONS[item.icon];
            const isCurrent = active.parent === item.href;
            const children = item.children ?? [];
            const isOpen = openSection === item.href && children.length > 0;
            const subId = `drawer-sub-${item.icon}`;
            return (
              <li key={item.href} className={item.separatorBefore ? "mt-2 border-t border-white/10 pt-2" : ""}>
                <div
                  className={`flex items-center rounded-lg transition-colors ${
                    isCurrent ? "bg-brand-green text-white" : "active:bg-white/10"
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active.child === item.href ? "page" : undefined}
                    className="flex h-12 flex-1 items-center gap-3.5 px-3 text-[15px] font-medium"
                  >
                    <Icon className="size-5 shrink-0" />
                    {item.label}
                  </Link>
                  {children.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : item.href)}
                      aria-expanded={isOpen}
                      aria-controls={subId}
                      aria-label={`${isOpen ? "Hide" : "Show"} ${item.label} options`}
                      className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg"
                    >
                      <ChevronDown className={`size-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <ul id={subId} className="mt-1 mb-1.5 space-y-0.5">
                    {children.map((child) => {
                      const current = active.child === child.href;
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={close}
                            aria-current={current ? "page" : undefined}
                            className={`relative flex h-11 items-center rounded-lg pr-3 pl-[50px] text-[14.5px] ${
                              current ? "font-semibold text-white" : "active:bg-white/10"
                            }`}
                          >
                            {current && (
                              <span
                                aria-hidden="true"
                                className="absolute left-[25px] h-4 w-0.5 rounded-full bg-brand-gold"
                              />
                            )}
                            {child.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        <div className="shrink-0 space-y-0.5 border-t border-white/10 px-2.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="flex h-12 items-center gap-3.5 rounded-lg px-3 text-[15px] active:bg-white/10"
          >
            <ExternalLink className="size-5" />
            Visit site
          </a>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex h-12 w-full items-center gap-3.5 rounded-lg px-3 text-[15px] text-red-300 active:bg-white/10"
            >
              <LogOut className="size-5" />
              Log Out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
