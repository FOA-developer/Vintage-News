"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import { deleteTerms, saveTerm } from "@/lib/terms/actions";
import { TERM_LABELS, termPath, type TermEditData, type TermKind } from "@/lib/terms/types";
import type { CategoryOption } from "@/lib/posts/types";
import { Notice } from "@/components/admin/ui/Notice";
import { btnPrimary, card, helpText, input, label, select, textarea, wpLink } from "@/components/admin/ui/styles";

/** Full "Edit Category" / "Edit Tag" form. */
export function TermEditForm({
  kind,
  term,
  parents,
}: {
  kind: TermKind;
  term: TermEditData;
  parents: CategoryOption[];
}) {
  const L = TERM_LABELS[kind];
  const router = useRouter();
  const [name, setName] = useState(term.name);
  const [slug, setSlug] = useState(term.slug);
  const [parent, setParent] = useState(term.parent ?? "");
  const [description, setDescription] = useState(term.description);
  const [busy, setBusy] = useState<null | "save" | "delete">(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // A category can't sit under itself or its own sub-categories.
  const blocked = new Set<string>([term.id]);
  if (kind === "category") {
    let grew = true;
    while (grew) {
      grew = false;
      for (const o of parents) {
        if (o.parent && blocked.has(o.parent) && !blocked.has(o.id)) {
          blocked.add(o.id);
          grew = true;
        }
      }
    }
  }

  const row =
    "grid gap-1.5 border-b border-admin-border px-4 py-4 last:border-0 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6 sm:px-6";

  return (
    <div className="max-w-3xl space-y-4">
      <Link href={L.base} className={`${wpLink} inline-flex min-h-10 items-center gap-1.5 font-medium`}>
        <ArrowLeft className="size-4" />
        Back to {L.cap === "Category" ? "Categories" : "Tags"}
      </Link>
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}{" "}
          {notice.type === "success" && (
            <Link href={L.base} className={`${wpLink} font-semibold`}>
              ← Go to {L.cap === "Category" ? "Categories" : "Tags"}
            </Link>
          )}
        </Notice>
      )}
      <form
        aria-label={`Edit ${L.cap}`}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy("save");
          const res = await saveTerm({ kind, id: term.id, name, slug, parent: parent || null, description }).catch(
            () => ({
              ok: false as const,
              error: "Could not save. Check your connection.",
            }),
          );
          setBusy(null);
          if (!res.ok) return setNotice({ type: "error", text: res.error });
          setSlug(res.slug);
          setNotice({ type: "success", text: `${L.cap} updated.` });
          router.refresh();
        }}
      >
        <div className={card}>
          <div className={row}>
            <label htmlFor="name" className={`${label} sm:pt-2.5`}>
              Name
            </label>
            <div>
              <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className={input} />
              <p className={helpText}>The name is how it appears on your site.</p>
            </div>
          </div>
          <div className={row}>
            <label htmlFor="slug" className={`${label} sm:pt-2.5`}>
              Slug
            </label>
            <div>
              <input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
              <p className={helpText}>
                The web-address version of the name. Changing it changes the {L.one} page&apos;s address.
              </p>
            </div>
          </div>
          {kind === "category" && (
            <div className={row}>
              <label htmlFor="parent" className={`${label} sm:pt-2.5`}>
                Parent Category
              </label>
              <div>
                <select
                  id="parent"
                  value={parent}
                  onChange={(e) => setParent(e.target.value)}
                  className={`${select} w-full`}
                >
                  <option value="">None</option>
                  {parents
                    .filter((o) => !blocked.has(o.id))
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {"   ".repeat(o.depth)}
                        {o.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}
          <div className={row}>
            <label htmlFor="description" className={`${label} sm:pt-2.5`}>
              Description
            </label>
            <div>
              <textarea
                id="description"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={textarea}
              />
              <p className={helpText}>Optional. Some page layouts show it on the {L.one} page.</p>
            </div>
          </div>
          <div className={row}>
            <span className={label}>Posts</span>
            <p className="text-[14px]">
              <Link href={`/admin/posts?${kind === "category" ? "cat" : "tag"}=${term.id}`} className={wpLink}>
                {term.count} post{term.count === 1 ? "" : "s"}
              </Link>{" "}
              ·{" "}
              <a
                href={termPath(kind, slug)}
                target="_blank"
                rel="noopener"
                className={`${wpLink} inline-flex items-center gap-1`}
              >
                View {L.one} page <ExternalLink className="size-3.5" />
              </a>
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button type="submit" disabled={!!busy || !name.trim()} className={btnPrimary}>
            {busy === "save" && <Loader2 className="size-4 animate-spin" />}
            Update
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={async () => {
              if (
                !window.confirm(
                  `Delete the ${L.one} “${term.name}” permanently? Posts are kept; they just lose this ${L.one}.`,
                )
              )
                return;
              setBusy("delete");
              const res = await deleteTerms({ kind, ids: [term.id] }).catch(() => null);
              setBusy(null);
              if (!res?.ok)
                return setNotice({ type: "error", text: res?.error ?? "Could not delete. Check your connection." });
              router.push(L.base);
            }}
            className="inline-flex min-h-10 items-center rounded-lg px-2 text-[14px] font-medium text-red-700 hover:bg-red-50 hover:underline"
          >
            Delete
          </button>
        </div>
      </form>
    </div>
  );
}
