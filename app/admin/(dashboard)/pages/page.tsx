import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { PagesList } from "@/components/admin/pages/PagesList";
import { btnSecondary } from "@/components/admin/ui/styles";
import { requireUser } from "@/lib/auth/session";
import { listPages } from "@/lib/pages/queries";
import { PAGE_VIEWS, type PageView } from "@/lib/pages/types";

export const metadata: Metadata = { title: "Pages" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Pages are for information that doesn’t change often, like <strong>About Us</strong>. Unlike posts, they don’t
          appear in the news lists; link to them from the footer or a post.
        </p>
        <p>
          Each page lives at its own short address, e.g. <strong>/about</strong>. Pages and posts can’t share an
          address.
        </p>
      </>
    ),
  },
  {
    title: "Actions",
    content: (
      <p>
        <strong>Edit</strong> opens the editor, <strong>Trash</strong> takes a page off the site (restore it from the
        Trash as a draft), and <strong>View</strong> opens it on the site.
      </p>
    ),
  },
];

export default async function PagesPage({ searchParams }: Props) {
  await requireUser("edit_pages");
  const sp = await searchParams;
  const requested = one(sp.post_status) as PageView | undefined;
  const view: PageView = requested && PAGE_VIEWS.includes(requested) ? requested : "all";
  const list = await listPages({ view, s: one(sp.s), page: Number(one(sp.paged)) });
  return (
    <AdminPage
      title="Pages"
      actions={
        <Link href="/admin/pages/new" className={btnSecondary}>
          Add Page
        </Link>
      }
      help={help}
      helpSidebar={<HelpSidebar />}
    >
      <PagesList
        items={list.items}
        total={list.total}
        totalPages={list.totalPages}
        page={list.page}
        view={view}
        s={list.s}
        counts={list.counts}
        builtIn={list.builtIn}
      />
    </AdminPage>
  );
}
