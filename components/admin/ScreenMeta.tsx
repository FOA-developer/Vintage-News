"use client";

import { useId, useState } from "react";
import { ChevronDown, CircleHelp, SlidersHorizontal } from "lucide-react";

export type HelpTab = { title: string; content: React.ReactNode };

type Props = {
  screenOptions?: React.ReactNode;
  help?: HelpTab[];
  helpSidebar?: React.ReactNode;
};

/** The "Screen Options" and "Help" tabs at the top right of a screen, with their drop-down panels. */
export function ScreenMeta({ screenOptions, help, helpSidebar }: Props) {
  const [open, setOpen] = useState<"options" | "help" | null>(null);
  const [tab, setTab] = useState(0);
  const id = useId();

  const toggle = (panel: "options" | "help") => setOpen((o) => (o === panel ? null : panel));
  const tabButton = (panel: "options" | "help") =>
    `inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition ${
      open === panel
        ? "border-brand-green/30 bg-white text-brand-green shadow-sm"
        : "border-admin-border bg-white/60 text-zinc-600 hover:bg-white hover:text-ink"
    }`;

  return (
    <div className="mb-3">
      {open === "options" && screenOptions && (
        <section
          id={`${id}-options`}
          aria-label="Screen Options"
          className="mb-3 rounded-xl border border-admin-border bg-white p-4 shadow-sm sm:p-5"
        >
          {screenOptions}
        </section>
      )}

      {open === "help" && help && help.length > 0 && (
        <section
          id={`${id}-help`}
          aria-label="Help"
          className="mb-3 overflow-hidden rounded-xl border border-admin-border bg-white shadow-sm md:flex"
        >
          <div
            role="tablist"
            aria-orientation="vertical"
            className="flex gap-1 overflow-x-auto border-b border-admin-border bg-zinc-50 p-2 md:w-48 md:shrink-0 md:flex-col md:border-r md:border-b-0"
          >
            {help.map((t, i) => (
              <button
                key={t.title}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={tab === i}
                aria-controls={`${id}-panel`}
                onClick={() => setTab(i)}
                className={`min-h-10 shrink-0 rounded-lg px-3 text-left text-[13px] font-medium whitespace-nowrap transition ${
                  tab === i
                    ? "bg-white text-brand-green shadow-sm ring-1 ring-admin-border"
                    : "text-zinc-600 hover:bg-white/70 hover:text-ink"
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id={`${id}-panel`}
            aria-labelledby={`${id}-tab-${tab}`}
            className="prose-admin min-w-0 flex-1 p-4 text-[14px] leading-relaxed text-zinc-700 sm:p-5"
          >
            {help[tab]?.content}
          </div>
          {helpSidebar && (
            <aside className="border-t border-admin-border p-4 text-[13px] leading-relaxed text-zinc-600 sm:p-5 md:w-56 md:shrink-0 md:border-t-0 md:border-l">
              {helpSidebar}
            </aside>
          )}
        </section>
      )}

      <div className="flex justify-end gap-2">
        {screenOptions && (
          <button
            type="button"
            onClick={() => toggle("options")}
            aria-expanded={open === "options"}
            aria-controls={`${id}-options`}
            className={tabButton("options")}
          >
            <SlidersHorizontal className="size-4" />
            Screen Options
            <ChevronDown className={`size-3.5 transition-transform ${open === "options" ? "rotate-180" : ""}`} />
          </button>
        )}
        {help && help.length > 0 && (
          <button
            type="button"
            onClick={() => toggle("help")}
            aria-expanded={open === "help"}
            aria-controls={`${id}-help`}
            className={tabButton("help")}
          >
            <CircleHelp className="size-4" />
            Help
            <ChevronDown className={`size-3.5 transition-transform ${open === "help" ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
}
