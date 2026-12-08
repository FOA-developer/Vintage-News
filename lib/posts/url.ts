import { siteConfig } from "@/lib/site";

/** Public URL of a post. One place to change if the URL scheme changes in Phase 7. */
export function postPath(slug: string): string {
  return `/${slug}`;
}

export function postUrl(slug: string): string {
  return `${siteConfig.url.replace(/\/$/, "")}${postPath(slug)}`;
}
