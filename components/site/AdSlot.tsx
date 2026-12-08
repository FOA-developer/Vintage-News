import { siteConfig } from "@/lib/site";
/**
 * Advertisement placeholder. Replace the inside with the ad network's code (e.g. Google AdSense)
 * when the client has an ad account. Sizes follow the standard IAB units.
 */
export function AdSlot({
  size,
  className = "",
}: {
  size: "leaderboard" | "billboard" | "rectangle" | "mobile";
  className?: string;
}) {
  if (!siteConfig.showAds) return null;
  const dims = {
    leaderboard: { w: 728, h: 90, label: "728 × 90" },
    billboard: { w: 970, h: 90, label: "970 × 90" },
    rectangle: { w: 300, h: 250, label: "300 × 250" },
    mobile: { w: 320, h: 100, label: "320 × 100" },
  }[size];
  return (
    <aside aria-label="Advertisement" className={`mx-auto w-full ${className}`} style={{ maxWidth: dims.w }}>
      <div
        className="flex w-full flex-col items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-center text-[11px] tracking-[0.2em] text-zinc-400 uppercase"
        style={{ aspectRatio: `${dims.w} / ${dims.h}` }}
      >
        <span>Advertisement</span>
        <span className="mt-0.5 tracking-normal normal-case">{dims.label}</span>
      </div>
    </aside>
  );
}
