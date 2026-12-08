import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { UsersList } from "@/components/admin/users/UsersList";
import { btnSecondary } from "@/components/admin/ui/styles";
import { requireUser } from "@/lib/auth/session";
import { getUserForEdit, listUsers, userOptions } from "@/lib/users/queries";

export const metadata: Metadata = { title: "Users" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

const help = [
  {
    title: "Overview",
    content: (
      <p>
        This screen lists everyone who can log in to the admin. Filter by role with the links at the top, or search by
        name or email. Tap a name to edit that person.
      </p>
    ),
  },
  {
    title: "Roles",
    content: (
      <ul>
        <li>
          <strong>Administrator:</strong> everything, including users, settings and SEO.
        </li>
        <li>
          <strong>Editor:</strong> writes, edits and publishes anyone’s posts; manages categories, tags, media and
          pages.
        </li>
        <li>
          <strong>Author:</strong> writes their own posts and submits them for review.
        </li>
      </ul>
    ),
  },
  {
    title: "Passwords",
    content: (
      <p>
        If someone can’t log in, open their profile and use <strong>Set new password</strong> (works even if email is
        down: tell them the new password yourself), or <strong>Send password reset email</strong>.
      </p>
    ),
  },
  {
    title: "Deleting users",
    content: (
      <p>
        When you delete a user you choose what happens to their posts: give them to someone else, or move them to the
        Trash. You can’t delete yourself or the last administrator.
      </p>
    ),
  },
];

export default async function UsersPage({ searchParams }: Props) {
  const me = await requireUser("manage_users");
  const sp = await searchParams;
  const created = one(sp.created);
  const [list, everyone, createdUser] = await Promise.all([
    listUsers({ role: one(sp.role), s: one(sp.s), page: Number(one(sp.paged)) }),
    userOptions(),
    created ? getUserForEdit(created) : null,
  ]);

  const initialNotice = createdUser
    ? {
        type: (one(sp.emailfail) ? "error" : "success") as "success" | "error",
        text: one(sp.emailfail)
          ? `New user ${createdUser.name} created, but the welcome email could not be sent. Give them their password yourself.`
          : `New user ${createdUser.name} created.${one(sp.emailed) ? ` An email with a link to set their password was sent to ${createdUser.email}.` : ""}`,
        userId: createdUser.id,
      }
    : null;

  return (
    <AdminPage
      title="Users"
      actions={
        <Link href="/admin/users/new" className={btnSecondary}>
          Add User
        </Link>
      }
      help={help}
      helpSidebar={<HelpSidebar />}
    >
      <UsersList
        key={created ?? "list"}
        items={list.items}
        total={list.total}
        totalPages={list.totalPages}
        page={list.page}
        role={list.role}
        s={list.s}
        roleCounts={list.roleCounts}
        allCount={list.allCount}
        meId={me.id}
        everyone={everyone}
        initialNotice={initialNotice}
      />
    </AdminPage>
  );
}
