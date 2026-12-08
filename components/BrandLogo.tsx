import Image from "next/image";
import { siteConfig } from "@/lib/site";

/**
 * The round logo badge. The source file (749×1024, black background) is cropped to a circle
 * around the badge, without stretching it. Swap for a transparent PNG/SVG when the client supplies one.
 */
export function BrandLogo({
  size,
  priority = false,
  className = "",
  alt = "",
}: {
  size: number;
  priority?: boolean;
  className?: string;
  /** Empty by default: the site name is almost always written next to the logo. */
  alt?: string;
}) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full bg-black ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={siteConfig.logo}
        alt={alt}
        fill
        sizes={`${size}px`}
        priority={priority}
        className="object-cover"
        style={{ objectPosition: "50% 48%" }}
      />
    </span>
  );
}
