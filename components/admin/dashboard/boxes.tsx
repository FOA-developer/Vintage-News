"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarClock,
  FileClock,
  FileText,
  FolderTree,
  Loader2,
  NotebookPen,
  PenLine,
  Send,
  Tags,
} from "lucide-react";
import { quickDraft } from "@/lib/posts/actions";
import { formatActivityDate } from "@/lib/dates";
import type { ActivityItem, DashboardData } from "@/lib/dashboard/queries";
import { postPath } from "@/lib/posts/url";
import { Notice } from "@/components/admin/ui/Notice";
import { Postbox } from "@/components/admin/ui/Postbox";
import { btnPrimary, input, label, textarea, wpLink } from "@/components/admin/ui/styles";

// ───────────────────────────── At a Glance ─────────────────────────────

export function GlanceBox({ data, canManageCategories }: { data: DashboardData; canManageCategories: boolean }) {
  const g = data.glance;
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const items: { icon: React.ReactNode; text: string; href: string | null; tone?: string }[] = [
    {
      icon: <FileText className="size-[18px]" />,
      text: n(g.published, "Published post", "Published posts"),
      href: "/admin/posts?post_status=publish",
    },
    {
      icon: <NotebookPen className="size-[18px]" />,
      text: n(g.drafts, "Draft", "Drafts"),
      href: "/admin/posts?post_status=draft",
    },
    {
      icon: <Send className="size-[18px]" />,
      text: n(g.pending, "Pending review", "Pending review"),
      href: "/admin/posts?post_status=pending",
      tone: g.pending > 0 ? "text-amber-700" : undefined,
    },
    {
      icon: <CalendarClock className="size-[18px]" />,
      text: n(g.scheduled, "Scheduled post", "Scheduled posts"),
      href: "/admin/posts?post_status=future",
    },
    ...(g.pages !== null
      ? [{ icon: <FileClock className="size-[18px]" />, text: n(g.pages, "Page", "Pages"), href: "/admin/pages" }]
      : []),
    {
      icon: <FolderTree className="size-[18px]" />,
      text: n(g.categories, "Category", "Categories"),
      href: canManageCategories ? "/admin/categories" : null,
    },
    {
      icon: <Tags className="size-[18px]" />,
      text: n(g.tags, "Tag", "Tags"),
      href: canManageCategories ? "/admin/tags" : null,
    },
  ];

  return (
    <Postbox title="At a Glance">
      {data.ownPostsOnly && <p className="mb-2 text-[13px] text-muted">Post counts are for your own posts.</p>}
      <ul className="grid grid-cols-1 gap-x-4 min-[420px]:grid-cols-2">
        {items.map((it) => {
          const inner = (
            <>
              <span className="text-brand-green">{it.icon}</span>
              <span className={it.tone}>{it.text}</span>
            </>
          );
          return (
            <li key={it.text}>
              {it.href ? (
                <Link
                  href={it.href}
                  className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 text-[14.5px] text-wp-link hover:bg-brand-green/5 hover:underline"
                >
                  {inner}
                </Link>
              ) : (
                <span className="flex min-h-11 items-center gap-3 text-[14.5px]">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
      {g.pending > 0 && !data.ownPostsOnly && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[13.5px] text-amber-900">
          {g.pending === 1 ? "1 post is" : `${g.pending} posts are`} waiting for review.{" "}
          <Link href="/admin/posts?post_status=pending" className="font-semibold underline">
            Review now
          </Link>
        </p>
      )}
    </Postbox>
  );
}

// ───────────────────────────── Activity ─────────────────────────────

function ActivityList({ heading, items, now }: { heading: string; items: ActivityItem[]; now: string }) {
  return (
    <div>
      <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{heading}</h3>
      <ul>
        {items.map((p) => (
          <li
            key={p.id}
            className="flex flex-col gap-0.5 border-b border-admin-border py-2.5 last:border-0 sm:flex-row sm:items-baseline sm:gap-4"
          >
            <span className="shrink-0 text-[13px] text-muted tabular-nums sm:w-40">
              {formatActivityDate(p.date, new Date(now))}
            </span>
            {p.canEdit ? (
              <Link
                href={`/admin/posts/${p.id}/edit`}
                className={`${wpLink} text-[14.5px] leading-snug`}
                aria-label={`Edit “${p.title}”`}
              >
                {p.title}
              </Link>
            ) : (
              <a
                href={postPath(p.slug)}
                target="_blank"
                rel="noopener"
                className={`${wpLink} text-[14.5px] leading-snug`}
              >
                {p.title}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ActivityBox({ data }: { data: DashboardData }) {
  const empty = data.publishingSoon.length === 0 && data.recentlyPublished.length === 0;
  return (
    <Postbox title="Recent Posts">
      {empty ? (
        <div className="py-6 text-center">
          <p className="text-[15px] font-semibold">No published posts yet</p>
          <Link href="/admin/posts/new" className={`${btnPrimary} mt-3`}>
            <PenLine className="size-4" />
            Write your first post
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.publishingSoon.length > 0 && (
            <ActivityList heading="Publishing soon" items={data.publishingSoon} now={data.now} />
          )}
          {data.recentlyPublished.length > 0 && (
            <ActivityList heading="Recently published" items={data.recentlyPublished} now={data.now} />
          )}
          <Link href="/admin/posts" className={`${wpLink} inline-flex min-h-10 items-center text-[14px] font-medium`}>
            View all posts →
          </Link>
        </div>
      )}
    </Postbox>
  );
}

// ───────────────────────────── Quick Draft ─────────────────────────────

export function QuickDraftBox({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string; id?: string } | null>(null);

  return (
    <Postbox title="Quick Draft">
      <form
        aria-label="Quick Draft"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const res = await quickDraft({ title, content }).catch(() => ({
            ok: false as const,
            error: "Could not save. Check your internet connection.",
          }));
          setBusy(false);
          if (!res.ok) return setNotice({ type: "error", text: res.error });
          setTitle("");
          setContent("");
          setNotice({ type: "success", text: "Draft saved.", id: res.id });
          router.refresh();
        }}
        className="space-y-3"
      >
        {notice && (
          <Notice type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.text}{" "}
            {notice.id && (
              <Link href={`/admin/posts/${notice.id}/edit`} className={`${wpLink} font-semibold`}>
                Edit draft
              </Link>
            )}
          </Notice>
        )}
        <div>
          <label htmlFor="qd-title" className={label}>
            Title
          </label>
          <input id="qd-title" value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="qd-content" className={label}>
            Content
          </label>
          <textarea
            id="qd-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind?"
            className={textarea}
          />
        </div>
        <button type="submit" disabled={busy || (!title.trim() && !content.trim())} className={btnPrimary}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Save Draft
        </button>
      </form>

      {data.recentDrafts.length > 0 && (
        <div className="mt-5 border-t border-admin-border pt-4">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold tracking-wide text-muted uppercase">Your recent drafts</h3>
            <Link
              href="/admin/posts?post_status=draft"
              className={`${wpLink} inline-flex min-h-10 items-center text-[13.5px]`}
            >
              View all drafts
            </Link>
          </div>
          <ul>
            {data.recentDrafts.map((d) => (
              <li key={d.id} className="border-b border-admin-border py-2.5 last:border-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <Link href={`/admin/posts/${d.id}/edit`} className={`${wpLink} text-[14.5px] font-medium`}>
                    {d.title}
                  </Link>
                  <span className="text-[12.5px] text-muted">{formatActivityDate(d.date, new Date(data.now))}</span>
                </div>
                {d.snippet && <p className="mt-0.5 line-clamp-2 text-[13.5px] text-zinc-600">{d.snippet}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Postbox>
  );
}
