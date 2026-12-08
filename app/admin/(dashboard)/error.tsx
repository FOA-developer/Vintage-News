"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { btnPrimary, card } from "@/components/admin/ui/styles";

/** Shown inside the admin frame when a screen fails to load (e.g. the database is unreachable). */
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className={`${card} mx-auto mt-6 flex max-w-lg flex-col items-center px-6 py-12 text-center`}>
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <WifiOff className="size-6" />
      </span>
      <h1 className="text-lg font-semibold">Something went wrong loading this screen</h1>
      <p className="mt-1.5 text-[15px] text-muted">
        This is usually a connection problem. Check your internet connection and try again.
      </p>
      <button type="button" onClick={reset} className={`${btnPrimary} mt-6`}>
        <RefreshCw className="size-4" />
        Try again
      </button>
    </div>
  );
}
