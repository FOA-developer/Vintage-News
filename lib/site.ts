/** Static site identity. Brand colours live in app/globals.css (CSS variables). */
export const siteConfig = {
  name: "Vintage Nigerian News",
  tagline: "Credible News as it Happens.",
  description:
    "Vintage Nigerian News: credible news as it happens, covering national news, politics, business, sports, entertainment and opinion.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  logo: "/brand/logo.jpeg",
  /** Dates are shown in Nigerian time (WAT, UTC+1, no daylight saving). */
  timeZone: "Africa/Lagos",
  utcOffsetMinutes: 60,

  /**
   * Advertising spaces. Off for now (no advertisers yet). Set to true to show the ad spaces
   * on the homepage, articles, category pages and search; see components/site/AdSlot.tsx.
   */
  showAds: false,

  /**
   * Main menu: category slugs in order. Any other categories go under "More".
   * Categories that don't exist yet are skipped.
   */
  mainNav: ["national", "politics", "business", "opinion", "entertainment", "sports", "columns"],
  /** Category blocks on the homepage, in order. */
  homeSections: ["national", "politics", "business", "sports", "entertainment", "opinion", "metro", "world"],

  /**
   * Social accounts. Leave a link empty ("") and its icon/button is hidden everywhere.
   * The client has none yet; paste the full URL here when one is created.
   */
  social: {
    facebook: "",
    x: "",
    instagram: "",
    youtube: "",
    whatsappChannel: "",
    telegram: "",
  },
  /** Contact details shown in the footer. Leave address empty to hide it. */
  contact: {
    address: "",
    phone: "0907 144 1204",
    /** International form for tap-to-call links. */
    phoneIntl: "+2349071441204",
    email: "immaculateenitan2@gmail.com",
  },
} as const;
