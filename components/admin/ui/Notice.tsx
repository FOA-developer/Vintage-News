"use client";

import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type Props = {
  type?: "success" | "error" | "info";
  children: React.ReactNode;
  onDismiss?: () => void;
  action?: React.ReactNode;
};

const styles = {
  success: { border: "border-l-wp-success", icon: <CheckCircle2 className="size-5 text-wp-success" /> },
  error: { border: "border-l-wp-error", icon: <AlertCircle className="size-5 text-wp-error" /> },
  info: { border: "border-l-wp-link", icon: <Info className="size-5 text-wp-link" /> },
};

/** Admin notice (WordPress-style left border), dismissible. */
export function Notice({ type = "success", children, onDismiss, action }: Props) {
  const s = styles[type];
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border border-l-4 border-admin-border bg-white py-2.5 pr-2 pl-3.5 text-[14px] shadow-sm ${s.border}`}
    >
      <span className="mt-0.5 shrink-0">{s.icon}</span>
      <div className="min-w-0 flex-1 py-0.5">
        {children} {action}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss this notice"
          className="-my-1 inline-flex size-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-ink"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
