"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { findActive, type MenuItem } from "@/lib/admin/menu";
import { MENU_ICONS } from "./icons";

type Props = { menu: MenuItem[]; folded: boolean; onToggleFold: () => void };

/**
 * Desktop side menu (≥768px), WordPress behaviour:
 * - the current section shows its submenu inline;
 * - other sections show a pop-out submenu on hover/focus;
 * - "Collapse menu" folds it to icons (remembered). Between 768–1023px it folds automatically.
 */
export function Sidebar({ menu, folded, onToggleFold }: Props) {
  const pathname = usePathname();
  const active = findActive(menu, pathname);

  // Icon-only when folded by the user, or automatically on tablet widths (md → lg).
  const label = folded ? "sr-only" : "sr-only lg:not-sr-only lg:truncate";
  const iconOnlyHover = folded
    ? "group-hover/item:block group-focus-within/item:block"
    : "max-lg:group-hover/item:block max-lg:group-focus-within/item:block";

  return (
    <aside
      className={`sticky top-14 z-30 hidden h-[calc(100dvh-3.5rem)] shrink-0 bg-admin-sidebar text-admin-sidebar-text md:block ${
        folded ? "w-[68px]" : "w-[68px] lg:w-60"
      }`}
    >
      <nav aria-label="Main menu" className="flex h-full flex-col">
        <ul className="flex-1 space-y-0.5 px-2.5 py-3">
          {menu.map((item) => {
            const Icon = MENU_ICONS[item.icon];
            const isCurrent = active.parent === item.href;
            const children = item.children ?? [];
            const flyoutVisibility =
              isCurrent || children.length === 0
                ? iconOnlyHover
                : "group-hover/item:block group-focus-within/item:block";

            return (
              <li
                key={item.href}
                className={`group/item relative ${item.separatorBefore ? "mt-3 border-t border-white/10 pt-3" : ""}`}
              >
                <Link
                  href={item.href}
                  aria-current={active.child === item.href ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 rounded-lg px-3 text-[14px] font-medium transition-colors ${
                    isCurrent
                      ? "bg-brand-green text-white shadow-sm"
                      : "hover:bg-white/[0.07] hover:text-white focus-visible:bg-white/[0.07] focus-visible:text-white focus-visible:outline-none"
                  }`}
                >
                  <Icon className="size-[19px] shrink-0" strokeWidth={isCurrent ? 2.25 : 1.75} />
                  <span className={label}>{item.label}</span>
                </Link>

                {/* Inline submenu for the current section (expanded menu only) */}
                {isCurrent && children.length > 0 && (
                  <ul className={folded ? "hidden" : "mt-1 mb-2 hidden space-y-0.5 lg:block"}>
                    {children.map((child) => (
                      <SubLink
                        key={child.href}
                        href={child.href}
                        label={child.label}
                        current={active.child === child.href}
                        inline
                      />
                    ))}
                  </ul>
                )}

                {/* Pop-out submenu (or label, when icon-only) */}
                <div className={`absolute top-0 left-full z-50 hidden pl-2.5 ${flyoutVisibility}`}>
                  <ul className="min-w-52 rounded-xl bg-admin-flyout py-2 shadow-2xl ring-1 shadow-black/30 ring-white/10">
                    <li className="px-4 pt-1 pb-1.5 text-[13px] font-semibold text-white">{item.label}</li>
                    {children.map((child) => (
                      <SubLink
                        key={child.href}
                        href={child.href}
                        label={child.label}
                        current={active.child === child.href}
                      />
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          onClick={onToggleFold}
          aria-label={folded ? "Expand menu" : "Collapse menu"}
          aria-pressed={folded}
          className="mx-2.5 mb-3 hidden h-11 items-center gap-3 rounded-lg px-3 text-[13px] text-admin-sidebar-text/80 transition hover:bg-white/[0.07] hover:text-white lg:flex"
        >
          {folded ? (
            <PanelLeftOpen className="size-[19px] shrink-0" />
          ) : (
            <PanelLeftClose className="size-[19px] shrink-0" />
          )}
          <span className={folded ? "sr-only" : ""}>Collapse menu</span>
        </button>
      </nav>
    </aside>
  );
}

function SubLink({
  href,
  label,
  current,
  inline = false,
}: {
  href: string;
  label: string;
  current: boolean;
  inline?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={current ? "page" : undefined}
        className={`relative flex h-9 items-center rounded-md text-[13.5px] transition-colors ${
          inline ? "pr-3 pl-[44px]" : "mx-1.5 px-2.5"
        } ${
          current
            ? "font-semibold text-white"
            : "text-admin-sidebar-text hover:bg-white/[0.07] hover:text-white focus-visible:bg-white/[0.07] focus-visible:outline-none"
        }`}
      >
        {current && inline && (
          <span aria-hidden="true" className="absolute left-[22px] h-4 w-0.5 rounded-full bg-brand-gold" />
        )}
        {label}
      </Link>
    </li>
  );
}
