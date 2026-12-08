"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";

/** Ask Cloudinary for a right-sized, auto-format (WebP/AVIF), auto-quality copy for each screen size. */
function cloudinaryLoader({ src, width, quality }: ImageLoaderProps) {
  if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) return src;
  return src.replace("/upload/", `/upload/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/`);
}

export function CldImage(props: ImageProps) {
  // eslint-disable-next-line jsx-a11y/alt-text -- alt is passed through in props
  return <Image loader={cloudinaryLoader} {...props} />;
}
