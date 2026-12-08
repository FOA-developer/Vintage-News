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

  /*
   * The values below are only the starting defaults. The client changes them in the admin:
   * Settings (tagline, contact, social links, menu, homepage sections) and SEO.
   */

  /** Main menu: category slugs in order. Any other categories go under "More". */
  mainNav: ["national", "politics", "business", "opinion", "entertainment", "sports", "columns"],
  /** Category blocks on the homepage, in order. */
  homeSections: ["national", "politics", "business", "sports", "entertainment", "opinion", "metro", "world"],

  /** Social accounts (none yet). An empty link hides its icon/banner. */
  social: {
    facebook: "",
    x: "",
    instagram: "",
    youtube: "",
    whatsappChannel: "",
    telegram: "",
  },
  /** Contact details shown in the footer and on About Us. Empty fields are hidden. */
  contact: {
    address: "",
    phone: "0907 144 1204",
    email: "immaculateenitan2@gmail.com",
  },
} as const;
