"use client";

import Form from "next/form";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ChevronDown, ExternalLink, LogOut, Menu, Plus, Search, UserRound, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { logoutAction } from "@/lib/auth/actions";
import { NEW_ITEMS } from "@/lib/admin/menu";
import { can, ROLE_LABELS } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/session";
import { siteConfig } from "@/lib/site";
import { Avatar } from "./Avatar";
import { MENU_ICONS } from "./icons";
import { useDismiss } from "./use-dismiss";

const iconButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white/70";
const menuPanel =
  "absolute right-0 top-[calc(100%+6px)] z-50 min-w-56 overflow-hidden rounded-xl border border-admin-border bg-white py-1.5 text-ink shadow-xl shadow-black/10";
const menuItem =
  "flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-ink transition hover:bg-zinc-50 focus-visible:bg-zinc-100 focus-visible:outline-none";

type Props = { user: SessionUser; drawerOpen: boolean; onOpenDrawer: () => void };

export function TopBar({ user, drawerOpen, onOpenDrawer }: Props) {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-1 bg-admin-topbar px-1.5 text-white sm:px-3">
      <button
        type="button"
        onClick={onOpenDrawer}
        aria-label="Open menu"
        aria-expanded={drawerOpen}
        aria-controls="admin-drawer"
        className={`${iconButton} md:hidden`}
      >
        <Menu className="size-6" />
      </button>

      <a
        href="/"
        target="_blank"
        rel="noopener"
        title="Visit site (opens in a new tab)"
        className="group flex h-11 min-w-0 items-center gap-2.5 rounded-lg px-1.5 transition hover:bg-white/10 sm:px-2"
      >
        <BrandLogo size={32} />
        <span className="hidden truncate font-headline text-[15px] font-semibold sm:inline">{siteConfig.name}</span>
        <ExternalLink className="hidden size-3.5 shrink-0 text-white/50 group-hover:text-white/80 sm:block" />
        <span className="sr-only">Visit site</span>
      </a>

      <div className="flex-1" />

      <TopSearch />
      <NewMenu user={user} />
      <ProfileMenu user={user} />
    </header>
  );
}

/** Search posts. Inline field on desktop; a full-width bar under the top bar on phones. */
function TopSearch() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Form action="/admin/posts" role="search" aria-label="Search all posts" className="relative mr-1 hidden md:block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50" />
        <input
          type="search"
          name="s"
          placeholder="Search posts…"
          aria-label="Search posts"
          className="h-10 w-56 rounded-lg border border-white/10 bg-white/10 pr-3 pl-9 text-sm text-white placeholder:text-white/50 transition-[width,background-color] outline-none focus:w-72 focus:border-transparent focus:bg-white focus:text-ink focus:placeholder:text-zinc-400 lg:w-64 lg:focus:w-80"
        />
      </Form>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close search" : "Search posts"}
        aria-expanded={open}
        className={`${iconButton} md:hidden`}
      >
        {open ? <X className="size-5" /> : <Search className="size-5" />}
      </button>
      {open && (
        <Form
          action="/admin/posts"
          role="search"
          // next/form starts the (client-side) navigation before this closes the bar.
          onSubmit={() => setOpen(false)}
          className="absolute inset-x-0 top-full flex gap-2 border-b border-admin-border bg-white p-3 shadow-lg md:hidden"
        >
          <input
            type="search"
            name="s"
            autoFocus
            placeholder="Search posts…"
            aria-label="Search posts"
            className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 px-3.5 text-base text-ink outline-none focus:border-brand-green focus:ring-4 focus:ring-brand-green/15"
          />
          <button type="submit" className="h-11 rounded-lg bg-brand-green px-4 text-sm font-semibold text-white">
            Search
          </button>
        </Form>
      )}
    </>
  );
}

function NewMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const items = NEW_ITEMS.filter((i) => can(user.role, i.capability));
  if (items.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white/70 sm:px-3"
      >
        <Plus className="size-5" />
        <span className="hidden sm:inline">New</span>
        <span className="sr-only sm:hidden">Add new</span>
        <ChevronDown className={`hidden size-4 transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className={menuPanel}>
          <p className="px-4 pt-1.5 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Add new</p>
          {items.map((item) => {
            const Icon = MENU_ICONS[item.icon];
            return (
              <Link key={item.href} href={item.href} role="menuitem" onClick={close} className={menuItem}>
                <Icon className="size-[18px] text-brand-green" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Howdy, ${user.name.split(" ")[0]}: account menu`}
        className="flex h-11 items-center gap-2 rounded-lg px-1.5 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white/70 sm:px-2"
      >
        <span className="hidden text-sm text-white/85 lg:inline">Howdy, {user.name.split(" ")[0]}</span>
        <Avatar name={user.name} url={user.avatarUrl} size={32} />
      </button>
      {open && (
        <div role="menu" className={`${menuPanel} w-72`}>
          <div className="flex items-center gap-3 border-b border-admin-border px-4 pt-2 pb-3.5">
            <Avatar name={user.name} url={user.avatarUrl} size={44} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-[13px] text-muted">{user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-brand-green/10 px-2 py-0.5 text-xs font-medium text-brand-green">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
          </div>
          <div className="pt-1.5">
            <Link href="/admin/profile" role="menuitem" onClick={close} className={menuItem}>
              <UserRound className="size-[18px] text-muted" />
              Edit Profile
            </Link>
            <form action={logoutAction}>
              <button type="submit" role="menuitem" className={`${menuItem} text-red-700`}>
                <LogOut className="size-[18px]" />
                Log Out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
