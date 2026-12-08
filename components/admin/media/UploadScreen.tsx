"use client";

import Link from "next/link";
import { useState } from "react";
import { cldUrl } from "@/lib/cloudinary-url";
import type { MediaItem } from "@/lib/posts/types";
import { btnSecondary, wpLink } from "@/components/admin/ui/styles";
import { Uploader } from "./Uploader";

/** "Upload New Media": uploader plus the files just uploaded, each with an Edit link. */
export function UploadScreen() {
  const [done, setDone] = useState<MediaItem[]>([]);
  return (
    <div className="max-w-3xl space-y-5">
      <Uploader onUploaded={(m) => setDone((d) => [m, ...d])} />
      {done.length > 0 && (
        <ul className="divide-y divide-admin-border rounded-xl border border-admin-border bg-white">
          {done.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-3 py-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail */}
              <img
                src={cldUrl(m.url, "w_96,h_96,c_fill,f_auto,q_auto")}
                alt=""
                className="size-12 rounded-md object-cover"
              />
              <span className="min-w-0 flex-1 truncate text-[14px]">{m.publicId.split("/").pop()}</span>
              <Link
                href={`/admin/media?item=${m.id}`}
                className={`${wpLink} inline-flex min-h-10 items-center px-2 text-[14px]`}
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/admin/media" className={btnSecondary}>
        Go to the Media Library
      </Link>
    </div>
  );
}
