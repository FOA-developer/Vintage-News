/**
 * Add Cloudinary transformations to an upload URL, e.g. "w_800,c_limit,f_auto,q_auto".
 * Non-Cloudinary URLs are returned unchanged.
 */
export function cldUrl(url: string, transform: string): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/${transform}/`);
}
