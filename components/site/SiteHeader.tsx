import { getBreakingNews, getNavigation } from "@/lib/public/queries";
import { getSettings } from "@/lib/settings/get";
import { BreakingTicker } from "./BreakingTicker";
import { NavBar } from "./NavBar";

/** One sticky bar: menu button, logo, sections, search. Then the breaking-news ticker. */
export async function SiteHeader() {
  const [nav, breaking, settings] = await Promise.all([getNavigation(), getBreakingNews(), getSettings()]);
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <NavBar main={nav.main} more={nav.more} social={settings.social} />
      <BreakingTicker posts={breaking} />
    </>
  );
}
