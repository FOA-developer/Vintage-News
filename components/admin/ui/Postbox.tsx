"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { card } from "./styles";

/** Collapsible box (WordPress "postbox"), used for the editor's side panels. */
export function Postbox({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={card}>
      <h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={id}
          className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-4 text-left text-[15px] font-semibold"
        >
          {title}
          <ChevronDown className={`size-5 shrink-0 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div id={id} hidden={!open} className="border-t border-admin-border px-4 py-4">
        {children}
      </div>
    </section>
  );
}
