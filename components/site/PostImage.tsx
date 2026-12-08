import type { CardImage } from "@/lib/public/types";
import { CldImage } from "./CldImage";

/**
 * A story's picture at a fixed shape (16:9 by default), lazy-loaded and sized for the screen.
 * Stories without a picture get a branded placeholder so the layout keeps its rhythm.
 */
export function PostImage({
  image,
  sizes,
  priority = false,
  aspect = "aspect-video",
  className = "",
}: {
  image: CardImage;
  sizes: string;
  priority?: boolean;
  aspect?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-brand-cream ${aspect} ${className}`}>
      {image ? (
        <CldImage
          src={image.url}
          alt={image.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand-cream to-[#e9dcbc]"
          aria-hidden="true"
        >
          <span className="font-headline text-[clamp(1rem,4vw,2rem)] font-bold tracking-widest text-brand-green/25">
            VNN
          </span>
        </div>
      )}
    </div>
  );
}
