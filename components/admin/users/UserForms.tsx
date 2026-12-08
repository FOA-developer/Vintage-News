"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2, Mail, UserPlus } from "lucide-react";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { formatDate } from "@/lib/dates";
import {
  changeOwnPassword,
  createUser,
  sendUserPasswordReset,
  setUserPassword,
  updateProfile,
  updateUser,
} from "@/lib/users/actions";
import type { UserEditData } from "@/lib/users/types";
import { Notice } from "@/components/admin/ui/Notice";
import { btnPrimary, btnSecondary, card, helpText, input, label, select, wpLink } from "@/components/admin/ui/styles";
import { AvatarField, generatePassword, PasswordField } from "./fields";

type NoticeState = { type: "success" | "error"; text: React.ReactNode } | null;

const ROLE_HELP: Record<UserRole, string> = {
  administrator: "Full control: posts, pages, media, users, settings and SEO.",
  editor: "Writes, edits and publishes anyone's posts; manages categories, tags, media and pages.",
  author: "Writes their own posts and submits them for review; an editor or administrator publishes them.",
};

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} p-4 sm:p-6`}>
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

function RoleSelect({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: UserRole;
  onChange: (r: UserRole) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        Role
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as UserRole)}
        className={`${select} w-full sm:w-72`}
      >
        {USER_ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      <p className={helpText}>{ROLE_HELP[value]}</p>
    </div>
  );
}

const required = <span className="font-normal text-muted"> (required)</span>;

// ───────────────────────────── Add New User ─────────────────────────────

export function AddUserForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("author");
  const [password, setPassword] = useState(() => generatePassword());
  const [sendEmail, setSendEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await createUser({ name, email, role, password, sendEmail });
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const params = new URLSearchParams({ created: res.id });
    if (res.emailed) params.set("emailed", "1");
    if (res.emailError) params.set("emailfail", "1");
    router.push(`/admin/users?${params}`);
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5" noValidate>
      {error && <Notice type="error">{error}</Notice>}
      <p className="text-[15px] text-muted">Create a brand new user and add them to this site.</p>
      <Section title="Account">
        <div>
          <label htmlFor="user-name" className={label}>
            Name{required}
          </label>
          <input
            id="user-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            className={input}
          />
          <p className={helpText}>Shown as the byline on their posts.</p>
        </div>
        <div>
          <label htmlFor="user-email" className={label}>
            Email{required}
          </label>
          <input
            id="user-email"
            type="email"
            inputMode="email"
            autoCapitalize="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
            className={input}
          />
          <p className={helpText}>They log in with this email address.</p>
        </div>
        <RoleSelect id="user-role" value={role} onChange={setRole} />
      </Section>

      <Section title="Password" description="A strong password has been generated. You can change it or type your own.">
        <PasswordField id="user-password" value={password} onChange={setPassword} />
        <label className="flex cursor-pointer items-start gap-3 text-[14.5px]">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-brand-green"
          />
          <span>
            <strong className="font-semibold">Send the new user an email about their account</strong>
            <span className="block text-[13px] text-muted">
              It includes a link to choose their own password (valid for 24 hours). If email isn’t working, untick this
              and give them the password above yourself.
            </span>
          </span>
        </label>
      </Section>

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
          Add New User
        </button>
        <Link href="/admin/users" className={btnSecondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

// ───────────────────────────── Password tools (admin, for another user) ─────────────────────────────

function AccountManagement({ user }: { user: UserEditData }) {
  const [showSet, setShowSet] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"set" | "email" | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);

  const save = async () => {
    setBusy("set");
    setNotice(null);
    const res = await setUserPassword({ id: user.id, password });
    setBusy(null);
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setShowSet(false);
    setPassword("");
    setNotice({
      type: "success",
      text: `New password saved. ${user.name} has been logged out everywhere and must use the new password. Remember to tell them what it is.`,
    });
  };

  const email = async () => {
    setBusy("email");
    setNotice(null);
    const res = await sendUserPasswordReset(user.id);
    setBusy(null);
    setNotice(
      res.ok
        ? { type: "success", text: `A password reset link has been emailed to ${res.email}.` }
        : { type: "error", text: res.error },
    );
  };

  return (
    <Section
      title="Account management"
      description="If they’ve forgotten their password or can’t log in, set a new one here, or email them a reset link."
    >
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}
      {showSet ? (
        <div className="space-y-3 rounded-lg border border-admin-border bg-zinc-50/60 p-4">
          <PasswordField id="new-password" labelText="New password" value={password} onChange={setPassword} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy !== null || !password} className={btnPrimary}>
              {busy === "set" ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
              Save new password
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSet(false);
                setPassword("");
              }}
              className={btnSecondary}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setPassword(generatePassword());
              setShowSet(true);
            }}
            className={btnSecondary}
          >
            <KeyRound className="size-4" />
            Set new password
          </button>
          <button type="button" onClick={email} disabled={busy !== null} className={btnSecondary}>
            {busy === "email" ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
            Send password reset email
          </button>
        </div>
      )}
    </Section>
  );
}

// ───────────────────────────── Edit User (admin) ─────────────────────────────

export function EditUserForm({ user, isSelf }: { user: UserEditData; isSelf: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<UserRole>(user.role);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await updateUser({ id: user.id, name, email, role, avatarUrl });
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setNotice({
      type: "success",
      text: (
        <>
          User updated.{" "}
          <Link href="/admin/users" className={wpLink}>
            ← Back to Users
          </Link>
        </>
      ),
    });
    router.refresh();
  };

  return (
    <div className="max-w-3xl space-y-5">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}
      <p className="text-[14px] text-muted">
        Member since {formatDate(user.createdAt)} ·{" "}
        <Link href={`/admin/posts?author=${user.id}`} className={`${wpLink} underline`}>
          {user.posts} post{user.posts === 1 ? "" : "s"}
        </Link>
      </p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Section title="Name and role">
          <div>
            <label htmlFor="user-name" className={label}>
              Name{required}
            </label>
            <input id="user-name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </div>
          <RoleSelect id="user-role" value={role} onChange={setRole} disabled={isSelf} />
          {isSelf && <p className="-mt-3 text-[13px] text-muted">You can’t change your own role.</p>}
        </Section>
        <Section title="Contact info">
          <div>
            <label htmlFor="user-email" className={label}>
              Email{required}
            </label>
            <input
              id="user-email"
              type="email"
              inputMode="email"
              autoCapitalize="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
            />
            <p className={helpText}>Used to log in and for password reset emails.</p>
          </div>
        </Section>
        <Section title="About the user">
          <AvatarField name={name} value={avatarUrl} onChange={setAvatarUrl} />
        </Section>
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update User
        </button>
      </form>
      {!isSelf && <AccountManagement user={user} />}
    </div>
  );
}

// ───────────────────────────── Profile (yourself) ─────────────────────────────

export function ProfileForm({ user }: { user: UserEditData }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);

  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNotice, setPwNotice] = useState<NoticeState>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await updateProfile({ name, email, avatarUrl });
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setNotice({ type: "success", text: "Profile updated." });
    router.refresh();
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwNotice(null);
    const res = await changeOwnPassword({ current, password });
    setPwBusy(false);
    if (!res.ok) return setPwNotice({ type: "error", text: res.error });
    setCurrent("");
    setPassword("");
    setPwNotice({
      type: "success",
      text: "Password changed. You’re still logged in here; any other phones or computers have been logged out.",
    });
  };

  return (
    <div className="max-w-3xl space-y-5">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}
      <p className="text-[14px] text-muted">
        {ROLE_LABELS[user.role]} · member since {formatDate(user.createdAt)}
      </p>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Section title="Name">
          <div>
            <label htmlFor="profile-name" className={label}>
              Name{required}
            </label>
            <input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
            <p className={helpText}>Shown as the byline on your posts.</p>
          </div>
        </Section>
        <Section title="Contact info">
          <div>
            <label htmlFor="profile-email" className={label}>
              Email{required}
            </label>
            <input
              id="profile-email"
              type="email"
              inputMode="email"
              autoCapitalize="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
            />
            <p className={helpText}>You log in with this address. Password reset emails go here.</p>
          </div>
        </Section>
        <Section title="About yourself">
          <AvatarField name={name} value={avatarUrl} onChange={setAvatarUrl} />
        </Section>
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Update Profile
        </button>
      </form>

      <form onSubmit={changePassword} noValidate>
        <Section title="Change password">
          {pwNotice && (
            <Notice type={pwNotice.type} onDismiss={() => setPwNotice(null)}>
              {pwNotice.text}
            </Notice>
          )}
          <PasswordField
            id="current-password"
            labelText="Current password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
            generate={false}
            meter={false}
          />
          <PasswordField id="profile-new-password" labelText="New password" value={password} onChange={setPassword} />
          <button type="submit" disabled={pwBusy || !current || !password} className={btnPrimary}>
            {pwBusy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Change password
          </button>
        </Section>
      </form>
    </div>
  );
}
