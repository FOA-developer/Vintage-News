import { siteConfig } from "@/lib/site";

/** Everything the client can change from Settings and SEO. Plain data: safe for client components. */
export type SiteSettings = {
  general: { tagline: string; description: string };
  contact: { phone: string; email: string; address: string };
  social: {
    facebook: string;
    x: string;
    instagram: string;
    youtube: string;
    whatsappChannel: string;
    telegram: string;
  };
  reading: {
    /** Category slugs in the main menu, in order. Other top-level categories go under "More". */
    mainNav: string[];
    /** Category blocks on the homepage, in order. */
    homeSections: string[];
  };
  seo: {
    homeTitle: string;
    homeDescription: string;
    shareImage: { url: string; publicId: string; alt: string };
    googleVerification: string;
    bingVerification: string;
    /** WordPress's "Discourage search engines from indexing this site". */
    discourageSearch: boolean;
    /** Ask Google not to list tag pages (they can look like thin, duplicate content). */
    noindexTags: boolean;
  };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  general: { tagline: siteConfig.tagline, description: siteConfig.description },
  contact: { phone: siteConfig.contact.phone, email: siteConfig.contact.email, address: siteConfig.contact.address },
  social: { ...siteConfig.social },
  reading: { mainNav: [...siteConfig.mainNav], homeSections: [...siteConfig.homeSections] },
  seo: {
    homeTitle: "",
    homeDescription: "",
    shareImage: { url: "", publicId: "", alt: "" },
    googleVerification: "",
    bingVerification: "",
    discourageSearch: false,
    noindexTags: false,
  },
};

/** "0907 144 1204" → "+2349071441204" for tap-to-call links (Nigerian numbers starting with 0). */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("234")) return `+${digits}`;
  if (digits.startsWith("0")) return `+234${digits.slice(1)}`;
  return digits;
}

/** Deep-merge stored values over the defaults, ignoring anything of the wrong type. */
export function withDefaults(stored: unknown): SiteSettings {
  const src = (stored && typeof stored === "object" ? stored : {}) as Record<string, Record<string, unknown>>;
  const out = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, Record<string, unknown>>;
  for (const [group, values] of Object.entries(out)) {
    const given = src[group];
    if (!given || typeof given !== "object") continue;
    for (const key of Object.keys(values)) {
      const def = values[key];
      const v = given[key];
      if (v === undefined || v === null) continue;
      if (Array.isArray(def)) {
        if (Array.isArray(v)) values[key] = v.filter((x) => typeof x === "string");
      } else if (typeof def === "object" && def) {
        if (typeof v === "object") values[key] = { ...(def as object), ...(v as object) };
      } else if (typeof v === typeof def) {
        values[key] = v;
      }
    }
  }
  return out as unknown as SiteSettings;
}
