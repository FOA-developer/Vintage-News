"use client";

import Link from "next/link";
import { ExternalLink, FolderTree, Image as ImageIcon, PenLine, Tags, UserRound, X } from "lucide-react";
import { useScreenOption } from "@/lib/admin/use-screen-option";
import { btnPrimary } from "@/components/admin/ui/styles";
import type { DashboardData } from "@/lib/dashboard/queries";
import type { PostCard } from "@/lib/public/types";
import { ActivityBox, GlanceBox, QuickDraftBox } from "./boxes";
import { SitePreviewBox } from "./SitePreviewBox";

const BOXES = [
  { id: "welcome", label: "Welcome" },
  { id: "glance", label: "At a Glance" },
  { id: "recent", label: "Recent Posts" },
  { id: "draft", label: "Quick Draft" },
  { id: "live", label: "Live on your site" },
] as const;
type BoxId = (typeof BOXES)[number]["id"];
type Visibility = Record<BoxId, boolean>;
const DEFAULT_VISIBILITY: Visibility = { welcome: true, glance: true, recent: true, draft: true, live: true };

const useBoxes = () => useScreenOption<Visibility>("dashboard.boxes", DEFAULT_VISIBILITY);

/** Screen Options panel content for the Dashboard. */
export function DashboardScreenOptions() {
  const [visible, setVisible] = useBoxes();
  return (
    <fieldset>
      <legend className="mb-1 text-[15px] font-semibold">Screen elements</legend>
      <p className="mb-3 text-[13px] text-muted">
        Some screen elements can be shown or hidden by using the checkboxes.
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        {BOXES.map((box) => (
          <label key={box.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={visible[box.id] ?? true}
              onChange={(e) => setVisible({ ...visible, [box.id]: e.target.checked })}
              className="size-[18px] accent-brand-green"
            />
            {box.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type WelcomeProps = { firstName: string; canManageCategories: boolean; canUpload: boolean };
type Props = WelcomeProps & { data: DashboardData; livePosts: PostCard[] };

export function DashboardBoxes({ firstName, canManageCategories, canUpload, data, livePosts }: Props) {
  const [visible, setVisible] = useBoxes();
  const show = (id: BoxId) => visible[id] !== false;

  return (
    <div className="space-y-5">
      {show("welcome") && (
        <WelcomePanel
          firstName={firstName}
          canManageCategories={canManageCategories}
          canUpload={canUpload}
          onDismiss={() => setVisible({ ...visible, welcome: false })}
        />
      )}

      {/* Phones: At a Glance, Quick Draft, Recent Posts. Desktop: two columns, Quick Draft on the right. */}
      <div className="grid items-start gap-5 lg:grid-flow-dense lg:grid-cols-2">
        {show("glance") && (
          <div className="lg:col-start-1">
            <GlanceBox data={data} canManageCategories={canManageCategories} />
          </div>
        )}
        {show("draft") && (
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <QuickDraftBox data={data} />
          </div>
        )}
        {show("recent") && (
          <div className="lg:col-start-1">
            <ActivityBox data={data} />
          </div>
        )}
      </div>

      {show("live") && <SitePreviewBox posts={livePosts} now={data.now} />}
    </div>
  );
}

function WelcomePanel({
  firstName,
  canManageCategories,
  canUpload,
  onDismiss,
}: WelcomeProps & { onDismiss: () => void }) {
  const quickLink =
    "flex min-h-11 items-center gap-3 rounded-lg px-2 -mx-2 text-[14.5px] text-ink transition hover:bg-brand-green/5 hover:text-brand-green";

  return (
    <section
      aria-labelledby="welcome-title"
      className="relative overflow-hidden rounded-2xl border border-brand-green/15 bg-gradient-to-br from-brand-cream/70 via-white to-white p-5 shadow-[0_1px_2px_rgba(16,32,26,0.04)] sm:p-7"
    >
      <button
        type="button"
        onClick={onDismiss}
        className="absolute top-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] text-zinc-600 transition hover:bg-black/5 hover:text-ink"
      >
        <X className="size-4" />
        Dismiss
      </button>

      <h2 id="welcome-title" className="pr-24 font-headline text-2xl font-semibold tracking-tight sm:text-[28px]">
        Welcome to your newsroom, {firstName}!
      </h2>
      <p className="mt-1.5 text-[15px] text-muted">Here are some links to get you started.</p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <h3 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Get started</h3>
          <Link href="/admin/posts/new" className={`${btnPrimary} w-full sm:w-auto`}>
            <PenLine className="size-4" />
            Write a new post
          </Link>
          <p className="mt-3 text-[14px] text-muted">
            or{" "}
            <Link href="/admin/posts" className="font-medium text-brand-green hover:underline">
              see all your posts
            </Link>
          </p>
        </div>

        <div>
          <h3 className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Next steps</h3>
          <ul>
            {canManageCategories && (
              <>
                <li>
                  <Link href="/admin/categories" className={quickLink}>
                    <FolderTree className="size-[18px] text-brand-green" /> Manage categories
                  </Link>
                </li>
                <li>
                  <Link href="/admin/tags" className={quickLink}>
                    <Tags className="size-[18px] text-brand-green" /> Manage tags
                  </Link>
                </li>
              </>
            )}
            {canUpload && (
              <li>
                <Link href="/admin/media/new" className={quickLink}>
                  <ImageIcon className="size-[18px] text-brand-green" /> Upload images
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-[13px] font-semibold tracking-wide text-muted uppercase">Your site</h3>
          <ul>
            <li>
              <a href="/" target="_blank" rel="noopener" className={quickLink}>
                <ExternalLink className="size-[18px] text-brand-green" /> View your site
              </a>
            </li>
            <li>
              <Link href="/admin/profile" className={quickLink}>
                <UserRound className="size-[18px] text-brand-green" /> Edit your profile
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
