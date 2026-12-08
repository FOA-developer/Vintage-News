"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff, ImagePlus, RefreshCw, X } from "lucide-react";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { Avatar } from "@/components/admin/shell/Avatar";
import { btnSecondary, helpText, input, label } from "@/components/admin/ui/styles";

/** A strong random password (no look-alike characters), like WordPress's "Generate password". */
export function generatePassword(length = 16): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*?";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

type Strength = { score: 0 | 1 | 2 | 3; label: string; color: string; width: string };

export function passwordStrength(pw: string): Strength {
  if (!pw) return { score: 0, label: "", color: "bg-zinc-200", width: "w-0" };
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const common = /^(password|123456|qwerty|admin|vintage|nigeria)/i.test(pw);
  if (pw.length < 8 || common) return { score: 0, label: "Too weak", color: "bg-red-500", width: "w-1/4" };
  if (pw.length < 10 || variety < 2) return { score: 1, label: "Weak", color: "bg-orange-500", width: "w-2/4" };
  if (pw.length < 14 || variety < 3) return { score: 2, label: "Medium", color: "bg-amber-400", width: "w-3/4" };
  return { score: 3, label: "Strong", color: "bg-brand-green-bright", width: "w-full" };
}

/** Password input with Show/Hide, Generate, Copy and a strength meter. */
export function PasswordField({
  id,
  value,
  onChange,
  labelText = "Password",
  autoComplete = "new-password",
  generate = true,
  meter = true,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  labelText?: string;
  autoComplete?: string;
  generate?: boolean;
  meter?: boolean;
}) {
  const [show, setShow] = useState(generate);
  const [copied, setCopied] = useState(false);
  const strength = passwordStrength(value);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the password is visible to copy by hand */
    }
  };

  return (
    <div>
      <label htmlFor={id} className={label}>
        {labelText}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            type={show ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            autoComplete={autoComplete}
            spellCheck={false}
            autoCapitalize="off"
            className={`${input} pr-12 font-mono`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-zinc-500 hover:text-ink"
          >
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        </div>
      </div>
      {meter && value && (
        <div className="mt-2" aria-live="polite">
          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
            <div className={`h-full rounded-full transition-all ${strength.color} ${strength.width}`} />
          </div>
          <p className="mt-1 text-[12.5px] font-medium text-muted">Strength: {strength.label}</p>
        </div>
      )}
      {generate && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onChange(generatePassword());
              setShow(true);
            }}
            className={btnSecondary}
          >
            <RefreshCw className="size-4" />
            Generate password
          </button>
          {value && (
            <button type="button" onClick={copy} className={btnSecondary}>
              {copied ? <Check className="size-4 text-brand-green" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Profile picture: choose from the Media Library (or upload), or remove. */
export function AvatarField({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className={label}>Profile picture</p>
      <div className="flex items-center gap-4">
        <Avatar name={name || "?"} url={value} size={72} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setOpen(true)} className={btnSecondary}>
            <ImagePlus className="size-4" />
            {value ? "Change picture" : "Choose picture"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className={btnSecondary}>
              <X className="size-4" />
              Remove
            </button>
          )}
        </div>
      </div>
      <p className={helpText}>Shown in the admin. Without a picture, initials are used.</p>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(m) => {
          onChange(m.url);
          setOpen(false);
        }}
        title="Profile picture"
        buttonLabel="Use as profile picture"
      />
    </div>
  );
}
