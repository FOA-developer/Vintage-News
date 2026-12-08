import { cldUrl } from "@/lib/cloudinary-url";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** Round avatar: the profile picture if there is one, otherwise the user's initials. */
export function Avatar({ name, url, size = 32 }: { name: string; url?: string; size?: number }) {
  if (url) {
    const px = Math.round(size * 2);
    return (
      // eslint-disable-next-line @next/next/no-img-element -- tiny, already sized by Cloudinary
      <img
        src={cldUrl(url, `w_${px},h_${px},c_fill,g_face,f_auto,q_auto`)}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-2 ring-white/15"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      data-initials={initials(name)}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-green font-semibold text-white ring-2 ring-white/15 before:content-[attr(data-initials)]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    />
  );
}
