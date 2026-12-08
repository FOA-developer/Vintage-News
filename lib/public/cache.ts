import "server-only";
import { revalidateTag } from "next/cache";

/** Cache tag for everything the public site reads from the database. */
export const CONTENT_TAG = "site-content";
/** Public pages refresh their data at least this often (seconds), e.g. for scheduled posts. */
export const CONTENT_REVALIDATE = 60;

/** Call after any change that affects the public site: it's updated on the next visit. */
export function revalidatePublicContent() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
}
