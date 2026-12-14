"use client";

import { useState } from "react";
import { Check, Link2, Mail, Share2 } from "lucide-react";
import { FacebookIcon, LinkedinIcon, TelegramIcon, WhatsappIcon, XIcon } from "./SocialIcons";

/**
 * Share an article. Every network button is a plain link (rendered on the server), so it works even
 * where JavaScript is limited, such as Opera Mini. "Copy link" and the phone share sheet ("More",
 * which reaches Instagram, Messenger, SMS, etc.) add to that when the browser supports them.
 */
export function ShareButtons({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const t = encodeURIComponent(title);
  const u = encodeURIComponent(url);
  const btn =
    "inline-flex size-11 items-center justify-center rounded-full text-white transition hover:brightness-110 focus-visible:ring-4 focus-visible:ring-brand-green/30";

  const networks = [
    { label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, bg: "bg-[#25D366]", icon: <WhatsappIcon className="size-5" /> },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, bg: "bg-[#1877F2]", icon: <FacebookIcon className="size-5" /> },
    { label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}`, bg: "bg-black", icon: <XIcon className="size-[18px]" /> },
    { label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}`, bg: "bg-[#229ED9]", icon: <TelegramIcon className="size-5" /> },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, bg: "bg-[#0A66C2]", icon: <LinkedinIcon className="size-[18px]" /> },
  ];

  // Shown when the browser can't copy or share by itself (e.g. Opera Mini): the reader copies it by hand.
  const showLink = () => window.prompt("Copy this link:", url);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[12px] font-bold tracking-[0.12em] text-muted uppercase">Share</span>
      {networks.map((n) => (
        <a
          key={n.label}
          className={`${btn} ${n.bg}`}
          href={n.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${n.label}`}
        >
          {n.icon}
        </a>
      ))}
      <a
        className={`${btn} bg-[#6B6B6B]`}
        href={`mailto:?subject=${t}&body=${t}%0A%0A${u}`}
        aria-label="Share by email"
      >
        <Mail className="size-5" />
      </a>
      <button
        type="button"
        className={`${btn} bg-zinc-600`}
        aria-label={copied ? "Link copied" : "Copy link"}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            showLink();
          }
        }}
      >
        {copied ? <Check className="size-5" /> : <Link2 className="size-5" />}
      </button>
      <button
        type="button"
        className={`${btn} bg-brand-green sm:hidden`}
        aria-label="More sharing options"
        onClick={async () => {
          if (typeof navigator.share === "function") {
            try {
              await navigator.share({ title, url });
            } catch {
              /* cancelled */
            }
          } else {
            showLink();
          }
        }}
      >
        <Share2 className="size-5" />
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
