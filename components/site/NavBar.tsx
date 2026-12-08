"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import type { NavCategory } from "@/lib/public/types";
import { termPath } from "@/lib/terms/types";
import { BrandLogo } from "@/components/BrandLogo";
import { useDismiss } from "@/components/admin/shell/use-dismiss";
import { hasSocialLinks, SocialLinks, type SocialSettings } from "./SocialIcons";

/**
 * The site header: one sticky green bar with the menu button, logo, sections and search.
 * The menu button (every screen size) opens a drawer with every section and a search box.
 */
export function NavBar({ main, more, social }: { main: NavCategory[]; more: NavCategory[]; social: SocialSettings }) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLLIElement>(null);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  useDismiss(moreRef, moreOpen, closeMore);

  // Close menus when the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setDrawer(false);
    setMoreOpen(false);
  }

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  const isActive = (slug: string) => pathname === termPath("category", slug);
  const item = (active: boolean) =>
    `flex h-14 items-center px-2.5 text-[13.5px] font-semibold tracking-wide uppercase transition xl:px-3 ${
      active
        ? "bg-black/20 text-white shadow-[inset_0_-3px_0_var(--brand-gold)]"
        : "text-white/95 hover:bg-black/15 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-brand-green shadow-[0_2px_6px_rgba(0,0,0,0.15)]">
      <nav aria-label="Sections">
        <div className="mx-auto flex h-14 max-w-7xl items-center px-1 sm:px-3">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
            aria-expanded={drawer}
            aria-controls="site-drawer"
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-md text-white hover:bg-black/15"
          >
            <Menu className="size-7" strokeWidth={2.25} />
          </button>
          <Link
            href="/"
            className="ml-1 flex min-w-0 shrink items-center gap-2 lg:mr-3"
            aria-label="Vintage Nigerian News, home"
          >
            <BrandLogo size={40} priority />
            <span className="truncate font-headline text-[18px] leading-none font-bold text-white lg:hidden xl:inline">
              Vintage Nigerian News
            </span>
          </Link>

          {/* Sections (wide screens; phones use the menu button) */}
          <ul className="hidden items-stretch lg:flex">
            <li>
              <Link href="/" className={item(pathname === "/")} aria-current={pathname === "/" ? "page" : undefined}>
                Home
              </Link>
            </li>
            {main.map((c) => (
              <li key={c.slug}>
                <Link
                  href={termPath("category", c.slug)}
                  className={item(isActive(c.slug))}
                  aria-current={isActive(c.slug) ? "page" : undefined}
                >
                  {c.name}
                </Link>
              </li>
            ))}
            {more.length > 0 && (
              <li ref={moreRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((o) => !o)}
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  className={item(more.some((c) => isActive(c.slug)))}
                >
                  More
                  <ChevronDown
                    className={`ml-1 size-4 transition ${moreOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {moreOpen && (
                  <ul className="absolute top-full left-0 z-50 min-w-52 border-t-2 border-brand-gold bg-white py-1.5 shadow-xl">
                    {more.map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={termPath("category", c.slug)}
                          className="block px-4 py-2.5 text-[14px] font-medium text-ink hover:bg-brand-cream/60 hover:text-brand-green"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )}
          </ul>
          <Link
            href="/search"
            aria-label="Search"
            className="ml-auto inline-flex size-12 shrink-0 items-center justify-center rounded-md text-white hover:bg-black/15"
          >
            <Search className="size-5" />
          </Link>
        </div>

        {/* Phone drawer */}
        <div
          className={`fixed inset-0 z-50 bg-black/50 transition-opacity ${drawer ? "opacity-100" : "pointer-events-none opacity-0"}`}
          onClick={() => setDrawer(false)}
          aria-hidden="true"
        />
        <div
          id="site-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          inert={!drawer}
          className={`fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ${
            drawer ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between bg-brand-green px-3 py-2">
            <Link href="/" className="flex items-center gap-2">
              <BrandLogo size={36} />
              <span className="font-headline text-[16px] font-bold text-white">Vintage Nigerian News</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawer(false)}
              aria-label="Close menu"
              className="inline-flex size-11 items-center justify-center text-white"
            >
              <X className="size-6" />
            </button>
          </div>
          <Form action="/search" role="search" className="flex gap-2 border-b border-zinc-200 p-3">
            <label htmlFor="drawer-search" className="sr-only">
              Search news
            </label>
            <input
              id="drawer-search"
              type="search"
              name="q"
              placeholder="Search news…"
              className="h-11 min-w-0 flex-1 rounded-md border border-zinc-300 px-3 text-base outline-none focus:border-brand-green"
            />
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex size-11 items-center justify-center rounded-md bg-brand-green text-white"
            >
              <Search className="size-5" />
            </button>
          </Form>
          <ul className="flex-1 overflow-y-auto py-1">
            <li>
              <Link
                href="/"
                className="flex min-h-12 items-center border-b border-zinc-100 px-4 text-[15px] font-semibold text-ink"
              >
                Home
              </Link>
            </li>
            {[...main, ...more].map((c) => (
              <li key={c.slug}>
                <Link
                  href={termPath("category", c.slug)}
                  aria-current={isActive(c.slug) ? "page" : undefined}
                  className={`flex min-h-12 items-center border-b border-zinc-100 px-4 text-[15px] font-semibold ${
                    isActive(c.slug) ? "border-l-4 border-l-brand-green bg-brand-cream/50 text-brand-green" : "text-ink"
                  }`}
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          {hasSocialLinks(social) && (
            <div className="border-t border-zinc-200 p-4">
              <p className="mb-2 text-[12px] font-semibold tracking-wider text-muted uppercase">Follow us</p>
              <SocialLinks
                social={social}
                className="gap-1"
                itemClassName="inline-flex size-11 items-center justify-center rounded-full bg-zinc-100 text-ink hover:bg-brand-green hover:text-white"
              />
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
