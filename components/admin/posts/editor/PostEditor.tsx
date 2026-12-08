"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { bulkPosts } from "@/lib/posts/actions";
import { formatTime } from "@/lib/dates";
import type { ActionResult, CategoryOption, PostEditData, PostStatus, SavedPost, TermRef } from "@/lib/posts/types";
import { postPath } from "@/lib/posts/url";
import { siteConfig } from "@/lib/site";
import { slugify } from "@/lib/slugify";
import { useNow } from "@/lib/admin/use-now";
import { useScreenOption } from "@/lib/admin/use-screen-option";
import { Notice } from "@/components/admin/ui/Notice";
import { btnGhost, btnPrimary, btnSecondary, wpLink } from "@/components/admin/ui/styles";
import { CategoriesBox, ExcerptBox, FeaturedImageBox, OptionsBox, SeoBox, TagsBox } from "./boxes";
import { PublishBox, publishLabels } from "./PublishBox";
import { RichTextEditor } from "./RichTextEditor";
import { htmlToText, initialState, snapshot, type EditorState } from "./state";

const AUTOSAVE_MS = 30_000;

export const EDITOR_BOXES = [
  { id: "categories", label: "Categories" },
  { id: "tags", label: "Tags" },
  { id: "featured", label: "Featured image" },
  { id: "excerpt", label: "Excerpt" },
  { id: "seo", label: "SEO" },
  { id: "options", label: "Story options" },
] as const;
type BoxId = (typeof EDITOR_BOXES)[number]["id"];
const DEFAULT_BOXES: Record<BoxId, boolean> = {
  categories: true,
  tags: true,
  featured: true,
  excerpt: true,
  seo: true,
  options: true,
};
export const useEditorBoxes = () => useScreenOption<Record<BoxId, boolean>>("editor.boxes", DEFAULT_BOXES);

type Props = {
  post: PostEditData | null;
  categories: CategoryOption[];
  mostUsedTags: TermRef[];
  canPublish: boolean;
  canManageCategories: boolean;
  canUpload: boolean;
  canDelete: boolean;
  authorName: string;
};

type Backup = { state: EditorState; at: number };
const backupKey = (id: string | null) => `vnn:post-backup:${id ?? "new"}`;

export function PostEditor(props: Props) {
  const router = useRouter();
  const [postId, setPostId] = useState<string | null>(props.post?.id ?? null);
  const [savedStatus, setSavedStatus] = useState<PostStatus | null>(props.post?.status ?? null);
  const [state, setState] = useState<EditorState>(() => initialState(props.post));
  const [savedSnap, setSavedSnap] = useState(() => snapshot(initialState(props.post)));
  const [categories, setCategories] = useState(props.categories);
  const [saving, setSaving] = useState<null | "save" | "publish" | "autosave" | "trash">(null);
  const [lastSaved, setLastSaved] = useState<{ at: string; auto: boolean } | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string; slug?: string } | null>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState("");
  const [boxes] = useEditorBoxes();
  const now = useNow();

  const dirty = snapshot(state) !== savedSnap;
  const published = savedStatus === "publish";
  const update = (patch: Partial<EditorState>) => setState((s) => ({ ...s, ...patch }));

  // ── Offer to restore a newer copy kept on this device ──
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem(backupKey(props.post?.id ?? null));
        if (!raw) return;
        const b = JSON.parse(raw) as Backup;
        const serverTime = props.post ? Date.parse(props.post.updatedAt) : 0;
        if (b.at > serverTime && snapshot(b.state) !== snapshot(initialState(props.post))) setBackup(b);
      } catch {
        /* ignore corrupt backups */
      }
    }, 0);
    return () => clearTimeout(t);
  }, [props.post]);

  // ── Keep a copy on this device while there are unsaved changes ──
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (dirty) localStorage.setItem(backupKey(postId), JSON.stringify({ state, at: Date.now() }));
        else localStorage.removeItem(backupKey(postId));
      } catch {
        /* storage full or blocked */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [state, dirty, postId]);

  // ── Warn before leaving with unsaved changes (closing the tab, or clicking an admin link) ──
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
      if (!window.confirm("You have unsaved changes. Leave this page anyway?\n\n(A copy is kept on this device.)")) {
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

  // ── Save ──
  async function save(intent: "save" | "publish" | "autosave"): Promise<SavedPost | null> {
    if (saving) return null;
    const sent = state;
    setSaving(intent);
    const offline = {
      ok: false as const,
      error: "Could not save. Check your internet connection. Your changes are kept on this device.",
    };
    const res: ActionResult<SavedPost> = await fetch("/api/admin/posts/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: postId ?? undefined,
        intent,
        status: sent.status,
        title: sent.title,
        slug: sent.slugTouched ? sent.slug : "",
        content: sent.content,
        excerpt: sent.excerpt,
        featuredImage: sent.featuredImage,
        visibility: sent.visibility,
        publishedAt: sent.publishedAt,
        categories: sent.categories,
        tags: sent.tags,
        seo: sent.seo,
        isFeatured: sent.isFeatured,
        isBreaking: sent.isBreaking,
      }),
    })
      .then(async (r) => {
        if (r.status === 401)
          return {
            ok: false as const,
            error:
              "Your session has expired. Log in again in a new tab, then save. Your changes are kept on this device.",
          };
        if (r.status === 403) return { ok: false as const, error: "Sorry, you are not allowed to do that." };
        return (await r.json()) as ActionResult<SavedPost>;
      })
      .catch(() => offline);
    setSaving(null);

    if (!res.ok) {
      if (intent !== "autosave") setNotice({ type: "error", text: res.error });
      return null;
    }

    const formStatus = res.status === "trash" ? "draft" : res.status;
    const savedState: EditorState = { ...sent, slug: res.slug, status: formStatus, publishedAt: res.publishedAt };
    setState((cur) => ({
      ...cur,
      slug: cur.slug === sent.slug ? res.slug : cur.slug,
      status: cur.status === sent.status ? formStatus : cur.status,
      publishedAt: cur.publishedAt === sent.publishedAt ? res.publishedAt : cur.publishedAt,
    }));
    setSavedSnap(snapshot(savedState));
    setSavedStatus(res.status);
    setLastSaved({ at: res.updatedAt, auto: intent === "autosave" });
    if (!postId) {
      setPostId(res.id);
      window.history.replaceState(null, "", `/admin/posts/${res.id}/edit`);
      try {
        localStorage.removeItem(backupKey(null));
      } catch {}
    }
    if (intent !== "autosave") {
      setNotice({ type: "success", text: res.message, slug: res.status === "publish" ? res.slug : undefined });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return res;
  }

  // ── Autosave every 30s (drafts only; published posts rely on the on-device copy) ──
  const autosaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    autosaveRef.current = () => {
      if (!dirty || saving || published) return;
      if (!state.title.trim() && !htmlToText(state.content)) return;
      void save("autosave");
    };
  });
  useEffect(() => {
    const t = setInterval(() => autosaveRef.current(), AUTOSAVE_MS);
    return () => clearInterval(t);
  }, []);

  const labels = publishLabels({
    savedStatus,
    status: state.status,
    publishedAt: state.publishedAt,
    canPublish: props.canPublish,
    now,
  });

  // "Update" keeps the chosen status; "Publish"/"Schedule"/"Submit for Review" publish.
  const onPrimary = () => void save(labels.primary === "Update" ? "save" : "publish");

  async function preview() {
    const win = window.open("", "_blank");
    let id = postId;
    if (!id) {
      const res = await save("save");
      if (!res) {
        win?.close();
        return;
      }
      id = res.id;
    }
    try {
      localStorage.setItem(
        `vnn:preview:${id}`,
        JSON.stringify({ state, authorName: props.authorName, at: Date.now() }),
      );
    } catch {}
    const url = `/admin/preview/${id}`;
    if (win) win.location.href = url;
    else window.open(url, "_blank");
  }

  async function trash() {
    if (!postId) return;
    setSaving("trash");
    const res = await bulkPosts({ ids: [postId], action: "trash" }).catch(() => null);
    setSaving(null);
    if (!res?.ok) return setNotice({ type: "error", text: res?.error ?? "Could not move the post to the Trash." });
    setSavedSnap(snapshot(state)); // no "unsaved changes" prompt
    try {
      localStorage.removeItem(backupKey(postId));
    } catch {}
    router.push(`/admin/posts?trashed=1&ids=${postId}`);
  }

  const words = htmlToText(state.content).split(" ").filter(Boolean).length;
  const statusLine = saving ? (
    <span className="inline-flex items-center gap-1.5">
      <Loader2 className="size-3.5 animate-spin" />
      {saving === "autosave" ? "Autosaving…" : "Saving…"}
    </span>
  ) : dirty ? (
    <span className="font-medium text-amber-700">Unsaved changes</span>
  ) : lastSaved ? (
    `${lastSaved.auto ? "Draft saved" : "Saved"} at ${formatTime(lastSaved.at)}.`
  ) : props.post ? (
    `Last edited at ${formatTime(props.post.updatedAt)}.`
  ) : (
    "Not saved yet."
  );

  const host = siteConfig.url.replace(/\/$/, "");
  const firstPara = htmlToText(state.content).slice(0, 160);

  return (
    <>
      <div className="mb-4 space-y-3">
        {backup && (
          <Notice
            type="info"
            onDismiss={() => {
              setBackup(null);
              try {
                localStorage.removeItem(backupKey(postId));
              } catch {}
            }}
          >
            There is a copy of this post on this device that is newer than the saved version.{" "}
            <button
              type="button"
              className={`${wpLink} font-semibold`}
              onClick={() => {
                setState(backup.state);
                setEditorKey((k) => k + 1);
                setBackup(null);
              }}
            >
              Restore that copy
            </button>
          </Notice>
        )}
        {notice && (
          <Notice type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.text}{" "}
            {notice.slug && (
              <a href={postPath(notice.slug)} target="_blank" rel="noopener" className={`${wpLink} font-semibold`}>
                View post
              </a>
            )}
          </Notice>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Title, permalink, editor */}
        <div className="min-w-0 space-y-3 lg:col-start-1 lg:row-start-1">
          <label htmlFor="post-title" className="sr-only">
            Title
          </label>
          <input
            id="post-title"
            value={state.title}
            onChange={(e) => {
              const title = e.target.value;
              update(state.slugTouched || published ? { title } : { title, slug: slugify(title) });
            }}
            placeholder="Add title"
            className="block h-14 w-full rounded-xl border border-admin-border bg-white px-4 font-headline text-[22px] font-semibold text-ink shadow-[0_1px_2px_rgba(16,32,26,0.04)] outline-none placeholder:font-normal placeholder:text-zinc-400 focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:h-16 sm:text-[26px]"
          />

          {(state.title || postId) && (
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
            key={editorKey}
            initialContent={state.content}
            onChange={(content) => update({ content })}
            canUpload={props.canUpload}
          />
          <p className="flex justify-between px-1 text-[13px] text-muted">
            <span>Word count: {words}</span>
            <span className="hidden sm:inline">{typeof statusLine === "string" ? statusLine : null}</span>
          </p>
        </div>

        {/* Side boxes (below the editor on phones) */}
        <aside className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label="Post settings">
          <PublishBox
            now={now}
            status={state.status}
            savedStatus={savedStatus}
            visibility={state.visibility}
            publishedAt={state.publishedAt}
            canPublish={props.canPublish}
            canDelete={props.canDelete}
            isNew={!postId}
            saving={saving}
            labels={labels}
            statusLine={statusLine}
            onChange={update}
            onSave={() => void save("save")}
            onPrimary={onPrimary}
            onPreview={() => void preview()}
            onTrash={() => void trash()}
          />
          {boxes.featured !== false && (
            <FeaturedImageBox
              image={state.featuredImage}
              onChange={(featuredImage) => update({ featuredImage })}
              canUpload={props.canUpload}
            />
          )}
          {boxes.categories !== false && (
            <CategoriesBox
              options={categories}
              selected={state.categories}
              onChange={(c) => update({ categories: c })}
              canManage={props.canManageCategories}
              onOptionsChange={setCategories}
            />
          )}
          {boxes.tags !== false && (
            <TagsBox tags={state.tags} onChange={(tags) => update({ tags })} mostUsed={props.mostUsedTags} />
          )}
          {boxes.options !== false && (
            <OptionsBox featured={state.isFeatured} breaking={state.isBreaking} onChange={update} />
          )}
        </aside>

        {/* Excerpt & SEO: under the editor on desktop, last on phones */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
          {boxes.excerpt !== false && <ExcerptBox value={state.excerpt} onChange={(excerpt) => update({ excerpt })} />}
          {boxes.seo !== false && (
            <SeoBox
              seo={state.seo}
              onChange={(seo) => update({ seo })}
              fallbackTitle={state.title}
              fallbackDescription={state.excerpt || firstPara}
              slug={state.slug || slugify(state.title)}
            />
          )}
        </div>
      </div>

      {/* Phone: actions always within reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-admin-border bg-white/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1 truncate text-[12.5px] text-muted">{statusLine}</div>
          {labels.save && (
            <button type="button" onClick={() => void save("save")} disabled={!!saving} className={btnSecondary}>
              {labels.save === "Save Draft" ? "Save" : labels.save}
            </button>
          )}
          <button type="button" onClick={onPrimary} disabled={!!saving} className={btnPrimary}>
            {saving === "publish" && <Loader2 className="size-4 animate-spin" />}
            {labels.primary}
          </button>
        </div>
      </div>
    </>
  );
}

/** Screen Options for the editor: show/hide boxes. */
export function EditorScreenOptions() {
  const [boxes, setBoxes] = useEditorBoxes();
  return (
    <fieldset>
      <legend className="mb-1 text-[15px] font-semibold">Boxes</legend>
      <p className="mb-3 text-[13px] text-muted">Choose which boxes appear on the post editor.</p>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        {EDITOR_BOXES.map((b) => (
          <label key={b.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={boxes[b.id] !== false}
              onChange={(e) => setBoxes({ ...boxes, [b.id]: e.target.checked })}
              className="size-[18px] accent-brand-green"
            />
            {b.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NewPostLink() {
  return (
    <Link href="/admin/posts/new" className={btnSecondary}>
      Add Post
    </Link>
  );
}
