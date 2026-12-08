"use client";

import { useCallback, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useDismiss } from "@/components/admin/shell/use-dismiss";

/**
 * "Share" row action. Phones: the native share sheet. Elsewhere: copy link + WhatsApp, Facebook, X.
 */
export function ShareAction({ title, url, className }: { title: string; url: string; className: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const onClick = async () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
      } catch {
        /* cancelled */
      }
      return;
    }
    setOpen((o) => !o);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const text = encodeURIComponent(title);
  const u = encodeURIComponent(url);
  const item = "flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm text-ink hover:bg-zinc-50";

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => void onClick()}
        aria-haspopup="menu"
        aria-expanded={open}
        className={className}
      >
        Share
      </button>
      {open && (
        <span
          role="menu"
          className="absolute top-full left-0 z-40 mt-1 block w-56 overflow-hidden rounded-xl border border-admin-border bg-white py-1.5 shadow-xl"
        >
          <button type="button" role="menuitem" onClick={() => void copy()} className={item}>
            {copied ? <Check className="size-4 text-wp-success" /> : <Copy className="size-4 text-muted" />}
            {copied ? "Link copied!" : "Copy link"}
          </button>
          <a
            role="menuitem"
            className={item}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://wa.me/?text=${text}%20${u}`}
          >
            <span className="size-4 rounded-full bg-[#25D366]" aria-hidden="true" /> WhatsApp
          </a>
          <a
            role="menuitem"
            className={item}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}
          >
            <span className="size-4 rounded-full bg-[#1877F2]" aria-hidden="true" /> Facebook
          </a>
          <a
            role="menuitem"
            className={item}
            target="_blank"
            rel="noopener noreferrer"
            href={`https://x.com/intent/post?text=${text}&url=${u}`}
          >
            <span className="size-4 rounded-full bg-black" aria-hidden="true" /> X (Twitter)
          </a>
        </span>
      )}
    </span>
  );
}
