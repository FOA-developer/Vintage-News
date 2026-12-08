"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { FacebookIcon, WhatsappIcon, XIcon } from "./SocialIcons";

/** Share an article: native share sheet on phones, plus WhatsApp, Facebook, X and Copy link. */
export function ShareButtons({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const t = encodeURIComponent(title);
  const u = encodeURIComponent(url);
  const btn =
    "inline-flex size-11 items-center justify-center rounded-full text-white transition hover:brightness-110 focus-visible:ring-4 focus-visible:ring-brand-green/30";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[12px] font-bold tracking-[0.12em] text-muted uppercase">Share</span>
      <a
        className={`${btn} bg-[#25D366]`}
        href={`https://wa.me/?text=${t}%20${u}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
      >
        <WhatsappIcon className="size-5" />
      </a>
      <a
        className={`${btn} bg-[#1877F2]`}
        href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
      >
        <FacebookIcon className="size-5" />
      </a>
      <a
        className={`${btn} bg-black`}
        href={`https://x.com/intent/post?text=${t}&url=${u}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
      >
        <XIcon className="size-[18px]" />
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
            window.prompt("Copy this link:", url);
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
            await navigator.clipboard?.writeText(url).catch(() => {});
            setCopied(true);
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
