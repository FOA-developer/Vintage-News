/** Shared admin class names (modern look, WordPress behaviour). */
export const card = "rounded-xl border border-admin-border bg-white shadow-[0_1px_2px_rgba(16,32,26,0.04)]";
export const cardHeader = "flex items-center justify-between gap-3 border-b border-admin-border px-4 py-3";
export const cardTitle = "text-[15px] font-semibold text-ink";

const btnBase =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
export const btnPrimary = `${btnBase} bg-brand-green text-white shadow-sm hover:bg-brand-green-bright focus-visible:ring-brand-green/30`;
export const btnSecondary = `${btnBase} border border-zinc-300 bg-white text-ink hover:border-zinc-400 hover:bg-zinc-50 focus-visible:ring-brand-green/20`;
export const btnGhost = `${btnBase} text-brand-green hover:bg-brand-green/10 focus-visible:ring-brand-green/20`;

/** WordPress-style blue links for row actions etc. */
export const wpLink = "text-wp-link hover:text-wp-link-hover underline-offset-2 hover:underline";

/** Form controls (16px text so phones don't zoom in). */
export const input =
  "block h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-ink placeholder:text-zinc-400 outline-none transition-[border-color,box-shadow] focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:text-sm";
export const textarea =
  "block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-ink placeholder:text-zinc-400 outline-none transition-[border-color,box-shadow] focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:text-sm";
export const select =
  "h-11 rounded-lg border border-zinc-300 bg-white pr-8 pl-3 text-base text-ink outline-none focus:border-brand-green focus:ring-4 focus:ring-brand-green/15 sm:h-10 sm:text-sm";
export const label = "mb-1.5 block text-[13px] font-semibold text-ink";
export const helpText = "mt-1.5 text-[13px] leading-relaxed text-muted";
