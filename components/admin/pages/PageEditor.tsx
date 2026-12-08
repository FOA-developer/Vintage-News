"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Loader2, Trash2 } from "lucide-react";
import { useNow } from "@/lib/admin/use-now";
import { formatActivityDate } from "@/lib/dates";
import { pagesAction } from "@/lib/pages/actions";
import type { PageEditData, SavedPage } from "@/lib/pages/types";
import type { ActionResult } from "@/lib/posts/types";
import { siteConfig } from "@/lib/site";
import { slugify } from "@/lib/slugify";
import { htmlToText } from "@/components/admin/posts/editor/state";
import { RichTextEditor } from "@/components/admin/posts/editor/RichTextEditor";
import { SeoBox } from "@/components/admin/posts/editor/boxes";
import { Notice } from "@/components/admin/ui/Notice";
import { Postbox } from "@/components/admin/ui/Postbox";
import { btnGhost, btnPrimary, btnSecondary, wpLink } from "@/components/admin/ui/styles";

type State = { title: string; slug: string; slugTouched: boolean; content: string; seo: PageEditData["seo"] };
type NoticeState = { type: "success" | "error"; text: string; link?: string } | null;

const snapshot = (s: State) => JSON.stringify([s.title, s.slug, s.content, s.seo]);

export function PageEditor({ page, canUpload }: { page: PageEditData; canUpload: boolean }) {
  const router = useRouter();
  const [pageId, setPageId] = useState(page.id);
  const [state, setState] = useState<State>({
    title: page.title,
    slug: page.slug,
    slugTouched: !!page.id,
    content: page.content,
    seo: page.seo,
  });
  const [savedStatus, setSavedStatus] = useState(page.status);
  const [savedSlug, setSavedSlug] = useState(page.slug);
  const [savedAt, setSavedAt] = useState(page.updatedAt);
  const [savedSnap, setSavedSnap] = useState(() => snapshot(state));
  const [saving, setSaving] = useState<"draft" | "publish" | "trash" | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState("");
  const top = useRef<HTMLDivElement>(null);

  const dirty = snapshot(state) !== savedSnap;
  const published = savedStatus === "publish";
  const update = (patch: Partial<State>) => setState((s) => ({ ...s, ...patch }));

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm("You have unsaved changes. Leave this page anyway?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  async function save(status: "draft" | "publish") {
    if (saving) return;
    const sent = state;
    setSaving(status);
    setNotice(null);
    let res: ActionResult<SavedPage>;
    try {
      const r = await fetch("/api/admin/pages/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: pageId,
          title: sent.title,
          slug: sent.slug,
          content: sent.content,
          status,
          seo: sent.seo,
        }),
      });
      res =
        r.status === 401
          ? { ok: false, error: "Your session has expired. Log in again in another tab, then save." }
          : await r.json();
    } catch {
      res = { ok: false, error: "Could not save. Check your internet connection and try again." };
    }
    setSaving(null);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!res.ok) return setNotice({ type: "error", text: res.error });

    const next = { ...sent, slug: res.slug, slugTouched: true };
    setState((cur) => (snapshot(cur) === snapshot(sent) ? next : { ...cur, slug: res.slug, slugTouched: true }));
    setSavedSnap(snapshot(next));
    setSavedStatus(res.status);
    setSavedSlug(res.slug);
    setSavedAt(res.updatedAt);
    const wasPublished = published;
    setNotice(
      res.status === "publish"
        ? { type: "success", text: wasPublished ? "Page updated." : "Page published.", link: `/${res.slug}` }
        : { type: "success", text: "Draft saved." },
    );
    if (!pageId) {
      setPageId(res.id);
      window.history.replaceState(null, "", `/admin/pages/${res.id}/edit`);
    }
  }

  async function trash() {
    if (!pageId || saving) return;
    if (!window.confirm("Move this page to the Trash?")) return;
    setSaving("trash");
    const res = await pagesAction({ ids: [pageId], action: "trash" });
    if (!res.ok) {
      setSaving(null);
      return setNotice({ type: "error", text: res.error });
    }
    setSavedSnap(snapshot(state)); // nothing to warn about
    router.push("/admin/pages?post_status=trash");
  }

  const now = useNow();
  const host = siteConfig.url.replace(/\/$/, "");
  const firstPara = useMemo(() => htmlToText(state.content).slice(0, 160), [state.content]);
  const words = useMemo(() => htmlToText(state.content).split(/\s+/).filter(Boolean).length, [state.content]);
  const statusText = published ? "Published" : pageId ? "Draft" : "Not saved yet";
  const statusLine = saving
    ? "Saving…"
    : dirty
      ? "Unsaved changes"
      : savedAt
        ? `Saved ${formatActivityDate(savedAt, now)}`
        : "";

  return (
    <>
      <div ref={top} className="mb-4 scroll-mt-28 space-y-3">
        {notice && (
          <Notice type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.text}{" "}
            {notice.link && (
              <a href={notice.link} target="_blank" rel="noopener" className={`${wpLink} font-semibold`}>
                View page
              </a>
            )}
          </Notice>
        )}
      </div>

      <div className="grid items-start gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-0 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          <label htmlFor="page-title" className="sr-only">
            Title
          </label>
          <input
            id="page-title"
            value={state.title}
            onChange={(e) => {
              const title = e.target.value;
              update(state.slugTouched ? { title } : { title, slug: slugify(title) });
            }}
            placeholder="Add title"
            className="block h-14 w-full rounded-xl border border-admin-border bg-white px-4 font-headline text-[22px] font-semibold text-ink shadow-[0_1px_2px_rgba(16,32,26,0.04)] outline-none placeholder:font-normal placeholder:text-zinc-400 focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:h-16 sm:text-[26px]"
          />

          {(state.title || pageId) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[13.5px] text-zinc-600">
              <span className="font-semibold text-ink">Permalink:</span>
              {editingSlug ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="break-all">{host}/</span>
                  <input
                    aria-label="URL slug"
                    autoFocus
                    value={slugDraft}
                    onChange={(e) => setSlugDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        update({ slug: slugify(slugDraft) || state.slug, slugTouched: true });
                        setEditingSlug(false);
                      }
                    }}
                    className="h-9 w-56 rounded-md border border-zinc-300 px-2 text-base outline-none focus:border-brand-green sm:text-sm"
                  />
                  <button
                    type="button"
                    className={`${btnSecondary} min-h-9 px-3`}
                    onClick={() => {
                      update({ slug: slugify(slugDraft) || state.slug, slugTouched: true });
                      setEditingSlug(false);
                    }}
                  >
                    OK
                  </button>
                  <button type="button" className={`${btnGhost} min-h-9 px-2`} onClick={() => setEditingSlug(false)}>
                    Cancel
                  </button>
                </span>
              ) : (
                <>
                  <span className="break-all">
                    {host}/<strong className="font-semibold text-ink">{state.slug || slugify(state.title)}</strong>
                  </span>
                  <button
                    type="button"
                    className={`${btnSecondary} min-h-9 px-3 text-[13px]`}
                    onClick={() => {
                      setSlugDraft(state.slug || slugify(state.title));
                      setEditingSlug(true);
                    }}
                  >
                    Edit
                  </button>
                </>
              )}
            </div>
          )}

          <RichTextEditor
            initialContent={page.content}
            onChange={(content) => update({ content })}
            canUpload={canUpload}
          />
          <p className="px-1 text-[13px] text-muted">Word count: {words}</p>

          <SeoBox
            seo={state.seo}
            onChange={(seo) => update({ seo })}
            fallbackTitle={state.title}
            fallbackDescription={firstPara}
            slug={state.slug || slugify(state.title)}
          />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Page settings">
          <Postbox title="Publish">
            <div className="space-y-4 text-[14px]">
              <div className="space-y-1.5">
                <p className="flex gap-1.5">
                  <span className="text-muted">Status:</span>
                  <span className="font-semibold">{statusText}</span>
                </p>
                {published && savedSlug && (
                  <div>
                    <a
                      href={`/${savedSlug}`}
                      target="_blank"
                      rel="noopener"
                      className={`${wpLink} inline-flex min-h-9 items-center gap-1`}
                    >
                      View page <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                )}
                {statusLine && <p className="text-[13px] text-muted">{statusLine}</p>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-border pt-4">
                {pageId ? (
                  <button
                    type="button"
                    onClick={trash}
                    disabled={!!saving}
                    className="inline-flex min-h-10 items-center gap-1.5 text-[13.5px] font-medium text-wp-error hover:underline"
                  >
                    <Trash2 className="size-4" />
                    Move to Trash
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  {!published && (
                    <button type="button" onClick={() => save("draft")} disabled={!!saving} className={btnSecondary}>
                      {saving === "draft" && <Loader2 className="size-4 animate-spin" />}
                      Save Draft
                    </button>
                  )}
                  <button type="button" onClick={() => save("publish")} disabled={!!saving} className={btnPrimary}>
                    {saving === "publish" && <Loader2 className="size-4 animate-spin" />}
                    {published ? "Update" : "Publish"}
                  </button>
                </div>
              </div>
              {published && (
                <button
                  type="button"
                  onClick={() => save("draft")}
                  disabled={!!saving}
                  className={`${wpLink} inline-flex min-h-9 items-center text-[13px]`}
                >
                  Switch to draft (take it off the site)
                </button>
              )}
            </div>
          </Postbox>
        </aside>
      </div>

      {/* Phone: actions always within reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-admin-border bg-white/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1 truncate text-[12.5px] text-muted">{statusLine || statusText}</div>
          {!published && (
            <button type="button" onClick={() => save("draft")} disabled={!!saving} className={btnSecondary}>
              Save
            </button>
          )}
          <button type="button" onClick={() => save("publish")} disabled={!!saving} className={btnPrimary}>
            {saving === "publish" && <Loader2 className="size-4 animate-spin" />}
            {published ? "Update" : "Publish"}
          </button>
        </div>
      </div>
    </>
  );
}
