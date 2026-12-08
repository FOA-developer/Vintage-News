"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { btnPrimary, card } from "@/components/admin/ui/styles";

export function Section({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`${card} scroll-mt-24 p-4 sm:p-6`}>
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {description && <p className="mt-1 text-[14px] text-muted">{description}</p>}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

/** Warn before leaving a settings screen with unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm("You have unsaved changes. Leave this page anyway?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/** "Save Changes": at the end of the form on computers, pinned to the bottom of the screen on phones. */
export function SaveBar({ busy, dirty }: { busy: boolean; dirty: boolean }) {
  const button = (
    <button type="submit" disabled={busy} className={btnPrimary}>
      {busy && <Loader2 className="size-4 animate-spin" />}
      Save Changes
    </button>
  );
  return (
    <>
      <div className="hidden lg:block">{button}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-admin-border bg-white/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-[12.5px] text-muted">
            {dirty ? "Unsaved changes" : "All changes saved"}
          </p>
          {button}
        </div>
      </div>
    </>
  );
}
