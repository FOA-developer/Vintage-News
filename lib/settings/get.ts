import "server-only";
import { unstable_cache } from "next/cache";
import { dbConnect } from "@/lib/db";
import { CONTENT_REVALIDATE, CONTENT_TAG } from "@/lib/public/cache";
import { Settings } from "@/models";
import { withDefaults, type SiteSettings } from "./types";

/** Current settings, straight from the database (admin screens). */
export async function readSettings(): Promise<SiteSettings> {
  await dbConnect();
  const doc = await Settings.findById("site").lean();
  return withDefaults(doc?.data);
}

/** Settings for the public site: cached and refreshed whenever they're saved. */
export const getSettings = unstable_cache(readSettings, ["site-settings"], {
  tags: [CONTENT_TAG],
  revalidate: CONTENT_REVALIDATE,
});
