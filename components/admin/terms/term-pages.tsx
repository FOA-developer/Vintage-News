import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import type { HelpTab } from "@/components/admin/ScreenMeta";
import { requireUser } from "@/lib/auth/session";
import { getCategoryOptions } from "@/lib/posts/queries";
import { getTermForEdit, listTerms, TERM_MAX_PER_PAGE } from "@/lib/terms/queries";
import { TERM_LABELS, termsPerPageCookie, type TermKind, type TermOrderBy } from "@/lib/terms/types";
import { TermEditForm } from "./TermEditForm";
import { TermsScreen, TermsScreenOptions } from "./TermsScreen";
import { wpLink } from "@/components/admin/ui/styles";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

function help(kind: TermKind): HelpTab[] {
  const many = kind === "category" ? "categories" : "tags";
  return [
    {
      title: "Overview",
      content:
        kind === "category" ? (
          <p>
            Categories are the sections of the site, like <strong>Politics</strong> or <strong>Sports</strong>. Each
            post should be in at least one. Categories can be nested: a <strong>Football</strong> category could sit
            inside <strong>Sports</strong>.
          </p>
        ) : (
          <p>
            Tags are keywords that link related stories, like <strong>Elections</strong> or <strong>Lagos</strong>.
            Unlike categories, tags have no hierarchy.
          </p>
        ),
    },
    {
      title: `Adding ${many}`,
      content: (
        <ul>
          <li>
            <strong>Name</strong>: how it appears on the site.
          </li>
          <li>
            <strong>Slug</strong>: the web-address version, e.g. <em>super-eagles</em>. Leave it empty and it&apos;s
            made from the name.
          </li>
          {kind === "category" && (
            <li>
              <strong>Parent</strong>: makes this a sub-category.
            </li>
          )}
          <li>
            <strong>Description</strong>: optional; some page layouts show it.
          </li>
        </ul>
      ),
    },
    {
      title: "Actions",
      content: (
        <p>
          Use <strong>Edit</strong> for the full form, <strong>Quick Edit</strong> to change the name and slug in the
          list, and <strong>Delete</strong> to remove it (posts are kept). The <strong>Count</strong> number opens the
          posts that use it.
        </p>
      ),
    },
  ];
}

export async function TermsListPage({ kind, searchParams }: { kind: TermKind; searchParams: Promise<SP> }) {
  await requireUser("manage_categories");
  const sp = await searchParams;
  const cookiePerPage = Number((await cookies()).get(termsPerPageCookie(kind))?.value);
  const perPage =
    Number.isFinite(cookiePerPage) && cookiePerPage >= 1 ? Math.min(TERM_MAX_PER_PAGE, Math.floor(cookiePerPage)) : 20;
  const page = Math.max(1, Math.floor(Number(one(sp.paged))) || 1);
  const s = one(sp.s)?.trim().slice(0, 100) || undefined;
  const ob = one(sp.orderby);
  const orderby: TermOrderBy | undefined = ob === "name" || ob === "slug" || ob === "count" ? ob : undefined;
  const order = one(sp.order) === "desc" ? "desc" : "asc";

  const [list, parents] = await Promise.all([
    listTerms(kind, { search: s, orderby, order, page, perPage }),
    kind === "category" ? getCategoryOptions() : Promise.resolve([]),
  ]);

  return (
    <AdminPage
      title={kind === "category" ? "Categories" : "Tags"}
      screenOptions={<TermsScreenOptions kind={kind} perPage={perPage} />}
      help={help(kind)}
      helpSidebar={<HelpSidebar />}
    >
      <TermsScreen
        kind={kind}
        items={list.items}
        total={list.total}
        totalPages={list.totalPages}
        page={page}
        query={{ s, orderby, order: orderby ? order : undefined }}
        parents={parents}
      />
    </AdminPage>
  );
}

export async function TermEditPage({ kind, params }: { kind: TermKind; params: Promise<{ id: string }> }) {
  await requireUser("manage_categories");
  const { id } = await params;
  const [term, parents] = await Promise.all([
    getTermForEdit(kind, id),
    kind === "category" ? getCategoryOptions() : Promise.resolve([]),
  ]);
  if (!term) notFound();
  const L = TERM_LABELS[kind];
  return (
    <AdminPage
      title={`Edit ${L.cap}`}
      actions={
        <Link href={L.base} className={`${wpLink} inline-flex min-h-10 items-center text-[14px]`}>
          {L.cap === "Category" ? "All Categories" : "All Tags"}
        </Link>
      }
      help={help(kind)}
      helpSidebar={<HelpSidebar />}
    >
      <TermEditForm kind={kind} term={term} parents={parents} />
    </AdminPage>
  );
}
