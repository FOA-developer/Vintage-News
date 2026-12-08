"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertTriangle, Loader2, Search, Trash2 } from "lucide-react";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { formatDate } from "@/lib/dates";
import { changeRoles, deleteUsers, sendUserPasswordReset } from "@/lib/users/actions";
import type { UserOption, UserRow } from "@/lib/users/types";
import { Avatar } from "@/components/admin/shell/Avatar";
import { Modal } from "@/components/admin/ui/Modal";
import { Notice } from "@/components/admin/ui/Notice";
import { Pagination } from "@/components/admin/ui/Pagination";
import { btnPrimary, btnSecondary, card, input, label, select, wpLink } from "@/components/admin/ui/styles";

type Props = {
  items: UserRow[];
  total: number;
  totalPages: number;
  page: number;
  role: UserRole | null;
  s: string;
  roleCounts: Record<UserRole, number>;
  allCount: number;
  meId: string;
  everyone: UserOption[];
  initialNotice: { type: "success" | "error"; text: string; userId?: string } | null;
};

type NoticeState = { type: "success" | "error"; text: React.ReactNode } | null;

const href = (role: UserRole | null, s?: string) => {
  const p = new URLSearchParams();
  if (role) p.set("role", role);
  if (s) p.set("s", s);
  const qs = p.toString();
  return `/admin/users${qs ? `?${qs}` : ""}`;
};

export function UsersList(props: Props) {
  const { items, role, s, meId } = props;
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<UserRow[] | null>(null);
  const [notice, setNotice] = useState<NoticeState>(
    props.initialNotice
      ? {
          type: props.initialNotice.type,
          text: (
            <>
              {props.initialNotice.text}{" "}
              {props.initialNotice.userId && (
                <Link href={`/admin/users/${props.initialNotice.userId}`} className={wpLink}>
                  Edit user
                </Link>
              )}
            </>
          ),
        }
      : null,
  );

  const selectable = items.filter((u) => u.id !== meId);
  const allSelected = selectable.length > 0 && selectable.every((u) => selected.includes(u.id));
  const toggle = (id: string) => setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]));
  const toggleAll = () => setSelected(allSelected ? [] : selectable.map((u) => u.id));
  const refresh = () => startTransition(() => router.refresh());

  const applyBulk = async () => {
    if (!selected.length) return setNotice({ type: "error", text: "Select one or more users first." });
    if (bulk === "delete") return setToDelete(items.filter((u) => selected.includes(u.id)));
    if (bulk.startsWith("role:")) {
      setBusy(true);
      const res = await changeRoles({ ids: selected, role: bulk.slice(5) as UserRole });
      setBusy(false);
      if (!res.ok) return setNotice({ type: "error", text: res.error });
      setNotice({
        type: "success",
        text: `Changed roles.${res.skippedSelf ? " Your own role was not changed." : ""}`,
      });
      setSelected([]);
      setBulk("");
      refresh();
    }
  };

  const sendReset = async (u: UserRow) => {
    setBusy(true);
    const res = await sendUserPasswordReset(u.id);
    setBusy(false);
    setNotice(
      res.ok
        ? { type: "success", text: `A password reset link has been emailed to ${res.email}.` }
        : { type: "error", text: res.error },
    );
  };

  const actions = (u: UserRow, hover: boolean) => (
    <div
      className={`mt-1.5 flex flex-wrap items-center gap-x-1 text-[13px] ${hover ? "md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" : ""}`}
    >
      <Link
        href={u.id === meId ? "/admin/profile" : `/admin/users/${u.id}`}
        className={`${wpLink} inline-flex min-h-9 items-center px-1`}
      >
        Edit
      </Link>
      {u.id !== meId && (
        <>
          <span className="text-zinc-300">|</span>
          <button
            type="button"
            onClick={() => setToDelete([u])}
            className="inline-flex min-h-9 items-center px-1 text-wp-error hover:underline"
          >
            Delete
          </button>
          <span className="text-zinc-300">|</span>
          <button
            type="button"
            onClick={() => sendReset(u)}
            disabled={busy}
            className={`${wpLink} inline-flex min-h-9 items-center px-1`}
          >
            Send password reset
          </button>
        </>
      )}
    </div>
  );

  const nameCell = (u: UserRow) => (
    <div className="flex items-center gap-3">
      <Avatar name={u.name} url={u.avatarUrl} size={40} />
      <div className="min-w-0">
        <Link
          href={u.id === meId ? "/admin/profile" : `/admin/users/${u.id}`}
          className="inline-block py-1 font-semibold text-wp-link hover:underline"
        >
          {u.name}
        </Link>
        {u.id === meId && <span className="ml-1.5 text-[12px] font-medium text-muted">(you)</span>}
      </div>
    </div>
  );

  const postsLink = (u: UserRow) =>
    u.posts > 0 ? (
      <Link
        href={`/admin/posts?author=${u.id}`}
        className={`${wpLink} underline`}
        aria-label={`${u.posts} posts by ${u.name}`}
      >
        {u.posts}
      </Link>
    ) : (
      <span className="text-zinc-500">0</span>
    );

  return (
    <div className="space-y-4">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {/* Role filter + search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter users by role" className="-mx-1 overflow-x-auto">
          <ul className="flex gap-1 px-1 text-[14px] whitespace-nowrap">
            {[null, ...USER_ROLES].map((r) => {
              const n = r ? props.roleCounts[r] : props.allCount;
              if (r && n === 0) return null;
              const current = role === r;
              return (
                <li key={r ?? "all"}>
                  <Link
                    href={href(r, s)}
                    aria-current={current ? "page" : undefined}
                    className={`inline-flex min-h-10 items-center rounded-lg px-3 ${current ? "bg-brand-green/10 font-semibold text-brand-green" : "text-wp-link hover:bg-zinc-100"}`}
                  >
                    {r ? ROLE_LABELS[r] : "All"} <span className="ml-1 text-zinc-600">({n})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Form action="/admin/users" role="search" className="flex gap-2">
          {role && <input type="hidden" name="role" value={role} />}
          <label htmlFor="user-search" className="sr-only">
            Search users
          </label>
          <input
            id="user-search"
            type="search"
            name="s"
            defaultValue={s}
            placeholder="Name or email"
            className={`${input} md:w-60`}
          />
          <button type="submit" className={btnSecondary}>
            <Search className="size-4 md:hidden" aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Search Users</span>
          </button>
        </Form>
      </div>
      {s && (
        <p className="text-[14px] text-muted">
          Search results for: <strong className="text-ink">“{s}”</strong>{" "}
          <Link href={href(role)} className={wpLink}>
            Clear search
          </Link>
        </p>
      )}

      {/* Bulk actions + pagination */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex gap-2">
          <label htmlFor="bulk-action" className="sr-only">
            Select bulk action
          </label>
          <select id="bulk-action" value={bulk} onChange={(e) => setBulk(e.target.value)} className={select}>
            <option value="">Bulk actions</option>
            <option value="delete">Delete</option>
            <optgroup label="Change role to…">
              {USER_ROLES.map((r) => (
                <option key={r} value={`role:${r}`}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </optgroup>
          </select>
          <button type="button" disabled={!bulk || busy} onClick={applyBulk} className={btnSecondary}>
            Apply
          </button>
        </div>
        <Pagination
          action="/admin/users"
          params={{ role: role ?? undefined, s: s || undefined }}
          total={props.total}
          totalPages={props.totalPages}
          page={props.page}
        />
      </div>

      <div className={`${card} relative overflow-hidden`} aria-busy={refreshing || busy}>
        {(refreshing || busy) && (
          <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-brand-green" aria-hidden="true" />
        )}
        {items.length === 0 ? (
          <p className="px-4 py-12 text-center text-[15px] text-muted">No users found.</p>
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full border-collapse text-left text-[14px] md:table">
              <thead className="border-b border-admin-border bg-zinc-50/70 text-[13px] text-zinc-600">
                <tr>
                  <th scope="col" className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all"
                      className="size-[18px] accent-brand-green"
                    />
                  </th>
                  <th scope="col" className="py-3 pr-4 font-semibold">
                    Name
                  </th>
                  <th scope="col" className="py-3 pr-4 font-semibold">
                    Email
                  </th>
                  <th scope="col" className="w-36 py-3 pr-4 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="w-20 py-3 pr-4 font-semibold">
                    Posts
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr
                    key={u.id}
                    className={`group border-b border-admin-border align-top last:border-0 ${selected.includes(u.id) ? "bg-brand-green/[0.04]" : "hover:bg-zinc-50/60"}`}
                  >
                    <td className="px-4 py-3.5">
                      {u.id !== meId && (
                        <input
                          type="checkbox"
                          checked={selected.includes(u.id)}
                          onChange={() => toggle(u.id)}
                          aria-label={`Select ${u.name}`}
                          className="mt-2.5 size-[18px] accent-brand-green"
                        />
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      {nameCell(u)}
                      <div className="pl-[52px]">{actions(u, true)}</div>
                    </td>
                    <td className="py-3.5 pr-4 break-all">
                      <a href={`mailto:${u.email}`} className={wpLink}>
                        {u.email}
                      </a>
                    </td>
                    <td className="py-3.5 pr-4">{ROLE_LABELS[u.role]}</td>
                    <td className="py-3.5 pr-4">{postsLink(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Phone cards */}
            <div className="md:hidden">
              <label className="flex min-h-12 items-center gap-3 border-b border-admin-border bg-zinc-50/70 px-4 text-[13.5px] font-semibold text-zinc-600">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="size-6 accent-brand-green"
                />
                Select all
              </label>
              <ul>
                {items.map((u) => (
                  <li
                    key={u.id}
                    className={`flex gap-3 border-b border-admin-border px-4 py-3.5 last:border-0 ${selected.includes(u.id) ? "bg-brand-green/[0.04]" : ""}`}
                  >
                    {u.id !== meId ? (
                      <input
                        type="checkbox"
                        checked={selected.includes(u.id)}
                        onChange={() => toggle(u.id)}
                        aria-label={`Select ${u.name}`}
                        className="mt-3 size-6 shrink-0 accent-brand-green"
                      />
                    ) : (
                      <span className="w-5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      {nameCell(u)}
                      <p className="mt-1.5 text-[13.5px] break-all text-zinc-700">{u.email}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {ROLE_LABELS[u.role]} · {postsLink(u)} post{u.posts === 1 ? "" : "s"} · since{" "}
                        {formatDate(u.createdAt)}
                      </p>
                      {actions(u, false)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      <DeleteUsersDialog
        users={toDelete}
        everyone={props.everyone}
        onClose={() => setToDelete(null)}
        onDeleted={(n) => {
          setToDelete(null);
          setSelected([]);
          setBulk("");
          setNotice({ type: "success", text: n === 1 ? "User deleted." : `${n} users deleted.` });
          refresh();
        }}
      />
    </div>
  );
}

/** WordPress's "Delete Users" confirmation: decide what happens to their posts. */
function DeleteUsersDialog({
  users,
  everyone,
  onClose,
  onDeleted,
}: {
  users: UserRow[] | null;
  everyone: UserOption[];
  onClose: () => void;
  onDeleted: (n: number) => void;
}) {
  return users ? (
    <DeleteDialogBody
      key={users.map((u) => u.id).join()}
      users={users}
      everyone={everyone}
      onClose={onClose}
      onDeleted={onDeleted}
    />
  ) : null;
}

function DeleteDialogBody({
  users,
  everyone,
  onClose,
  onDeleted,
}: {
  users: UserRow[];
  everyone: UserOption[];
  onClose: () => void;
  onDeleted: (n: number) => void;
}) {
  const ids = users.map((u) => u.id);
  const others = everyone.filter((u) => !ids.includes(u.id));
  const posts = users.reduce((n, u) => n + u.posts, 0);
  const [content, setContent] = useState<"reassign" | "trash">("reassign");
  const [reassignTo, setReassignTo] = useState(others[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    const res = await deleteUsers({ ids, content: posts > 0 ? content : "trash", reassignTo });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onDeleted(res.deleted);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={users.length === 1 ? "Delete user" : `Delete ${users.length} users`}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy || (content === "reassign" && posts > 0 && !reassignTo)}
            className={`${btnPrimary} bg-wp-error hover:bg-red-700`}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Confirm Deletion
          </button>
        </>
      }
    >
      <div className="space-y-4 text-[14.5px]">
        {error && <Notice type="error">{error}</Notice>}
        <p>You have chosen to delete:</p>
        <ul className="space-y-1.5">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-2.5">
              <Avatar name={u.name} url={u.avatarUrl} size={28} />
              <span className="min-w-0">
                <strong className="font-semibold">{u.name}</strong>{" "}
                <span className="break-all text-muted">({u.email})</span>
              </span>
            </li>
          ))}
        </ul>
        {posts > 0 ? (
          <fieldset className="space-y-3 rounded-lg border border-admin-border p-4">
            <legend className="px-1 font-semibold">
              What should happen to {users.length === 1 ? "their" : "these users’"} {posts} post{posts === 1 ? "" : "s"}
              ?
            </legend>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="content"
                checked={content === "reassign"}
                onChange={() => setContent("reassign")}
                className="mt-1 size-6 accent-brand-green"
              />
              <span className="flex-1">
                Give them to another user
                {content === "reassign" && (
                  <>
                    <label htmlFor="reassign-to" className={`${label} mt-2`}>
                      New author
                    </label>
                    <select
                      id="reassign-to"
                      value={reassignTo}
                      onChange={(e) => setReassignTo(e.target.value)}
                      className={`${select} w-full`}
                    >
                      {others.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="content"
                checked={content === "trash"}
                onChange={() => setContent("trash")}
                className="mt-1 size-6 accent-brand-green"
              />
              <span>
                Move them to the Trash
                <span className="block text-[13px] text-muted">
                  They come off the site. You can restore them from Posts → Trash.
                </span>
              </span>
            </label>
          </fieldset>
        ) : (
          <p className="text-muted">{users.length === 1 ? "They have" : "These users have"} no posts.</p>
        )}
        <p className="flex items-start gap-2 text-[13px] text-muted">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Deleted users can no longer log in. This can’t be undone.
        </p>
      </div>
    </Modal>
  );
}
