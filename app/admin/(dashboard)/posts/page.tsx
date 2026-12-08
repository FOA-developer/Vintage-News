import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { PostsList, PostsScreenOptions } from "@/components/admin/posts/PostsList";
import { btnSecondary } from "@/components/admin/ui/styles";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import {
  getCategoryOptions,
  getPostMonths,
  getStatusCounts,
  listPosts,
  LIST_VIEWS,
  MAX_PER_PAGE,
} from "@/lib/posts/queries";
import { getTermForEdit } from "@/lib/terms/queries";
import { getUserForEdit } from "@/lib/users/queries";
import { POSTS_PER_PAGE_COOKIE, type ListView } from "@/lib/posts/types";

export const metadata: Metadata = { title: "Posts" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

const help = [
  {
    title: "Overview",
    content: (
      <p>
        This screen lists all your posts. Use the status buttons at the top (All, Published, Drafts…) to narrow the
        list, or search by title. Choose which columns appear and how many posts per page in{" "}
        <strong>Screen Options</strong>.
      </p>
    ),
  },
  {
    title: "Available Actions",
    content: (
      <ul>
        <li>
          <strong>Edit</strong> opens the full editor. <strong>Quick Edit</strong> changes the title, slug, date,
          status, categories and tags right here.
        </li>
        <li>
          <strong>Trash</strong> moves a post to the Trash (you can <strong>Undo</strong>). From the Trash you can
          restore it or delete it permanently.
        </li>
        <li>
          <strong>View</strong> opens the live post. <strong>Share</strong> sends the link to WhatsApp, Facebook or X
          (on a phone it opens your share menu).
        </li>
      </ul>
    ),
  },
  {
    title: "Bulk Actions",
    content: (
      <p>
        Tick several posts, choose <strong>Edit</strong> or <strong>Move to Trash</strong> from{" "}
        <strong>Bulk actions</strong> and tap <strong>Apply</strong>. Bulk Edit can change the status, add categories or
        tags, and mark posts as Featured or Breaking.
      </p>
    ),
  },
  {
    title: "Search",
    content: (
      <p>
        Search matches whole words in post titles, e.g. <strong>budget</strong> finds “2027 Budget passed”. Combine it
        with the date and category filters.
      </p>
    ),
  },
];

export default async function PostsPage({ searchParams }: Props) {
  const user = await requireUser("edit_posts");
  const sp = await searchParams;
  const canEditOthers = can(user.role, "edit_others_posts");

  const requested = one(sp.post_status) as ListView | undefined;
  let view: ListView = requested && LIST_VIEWS.includes(requested) ? requested : "all";
  if (view === "mine" && !canEditOthers) view = "all";

  const cookiePerPage = Number((await cookies()).get(POSTS_PER_PAGE_COOKIE)?.value);
  const perPage =
    Number.isFinite(cookiePerPage) && cookiePerPage >= 1 ? Math.min(MAX_PER_PAGE, Math.floor(cookiePerPage)) : 20;
  const page = Math.max(1, Math.floor(Number(one(sp.paged))) || 1);
  const search = one(sp.s)?.trim().slice(0, 100) || undefined;
  const cat = one(sp.cat) || undefined;
  const tag = one(sp.tag) || undefined;
  const month = one(sp.m) || undefined;
  const author = (canEditOthers && one(sp.author)) || undefined;

  const [list, counts, months, categories, tagTerm, authorUser] = await Promise.all([
    listPosts(user, { view, search, category: cat, tag, author, month, page, perPage }),
    getStatusCounts(user),
    getPostMonths(user),
    getCategoryOptions(),
    tag ? getTermForEdit("tag", tag) : null,
    author ? getUserForEdit(author) : null,
  ]);

  const ids = one(sp.ids);
  const trashedIds = one(sp.trashed) && ids ? ids.split(",").filter((id) => /^[a-f0-9]{24}$/i.test(id)) : undefined;

  return (
    <AdminPage
      title="Posts"
      actions={
        <Link href="/admin/posts/new" className={btnSecondary}>
          Add Post
        </Link>
      }
      screenOptions={<PostsScreenOptions perPage={perPage} />}
      help={help}
      helpSidebar={<HelpSidebar />}
    >
      <PostsList
        items={list.items}
        total={list.total}
        totalPages={list.totalPages}
        page={page}
        query={{ view, s: search, cat, tag, m: month, author }}
        counts={counts}
        months={months}
        categories={categories}
        canEditOthers={canEditOthers}
        canPublish={can(user.role, "publish_posts")}
        trashedIds={trashedIds}
        tagName={tagTerm?.name}
        authorName={authorUser?.name}
      />
    </AdminPage>
  );
}
