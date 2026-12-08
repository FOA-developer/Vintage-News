import { DEFAULT_SETTINGS, phoneHref, type SiteSettings } from "@/lib/settings/types";
import { siteConfig } from "@/lib/site";
import type { StaticPage } from "./types";

type Info = Pick<SiteSettings, "general" | "contact">;

/**
 * Built-in pages, shown until a page with the same address is published in the admin
 * (Pages screen, Phase 8), which then takes over.
 *
 * PLACEHOLDER TEXT: replace with the client's own About Us copy.
 */
const DEFAULT_PAGES: Record<string, (info: Info) => Omit<StaticPage, "updatedAt">> = {
  about: ({ general, contact }) => ({
    title: "About Us",
    slug: "about",
    content: `
<p><strong>${siteConfig.name}</strong> is a Nigerian news platform committed to <em>${general.tagline.replace(/\.$/, "")}</em>. We bring readers timely, accurate and balanced reporting on the stories that shape the nation.</p>
<h2>Who we are</h2>
<p>We are a team of journalists, editors and contributors who believe that every Nigerian deserves access to reliable information. Our newsroom follows events across the country and beyond, from the corridors of power to the streets of our towns and cities.</p>
<h2>What we cover</h2>
<ul>
<li><strong>National news and politics:</strong> government, elections and public policy.</li>
<li><strong>Business:</strong> the economy, markets and enterprise.</li>
<li><strong>Sports and entertainment:</strong> the people and events Nigerians care about.</li>
<li><strong>Opinion and columns:</strong> analysis and commentary from a range of voices.</li>
</ul>
<h2>Our mission</h2>
<p>Our mission is to inform, educate and empower our readers with news they can trust. We report fairly, check our facts and correct our mistakes openly.</p>
<h2>Our values</h2>
<ul>
<li><strong>Accuracy:</strong> we verify before we publish.</li>
<li><strong>Fairness:</strong> we give every side a voice.</li>
<li><strong>Independence:</strong> we report without fear or favour.</li>
</ul>
${contactBlock(contact)}
`.trim(),
  }),
};

function contactBlock({ phone, email }: Info["contact"]): string {
  const ways = [
    phone && `call us on <a href="tel:${phoneHref(phone)}">${phone}</a>`,
    email && `email <a href="mailto:${email}">${email}</a>`,
  ].filter(Boolean);
  if (!ways.length) return "";
  return `<h2>Get in touch</h2>
<p>Have a story tip, feedback or an enquiry? ${ways.join(" or ").replace(/^c/, "C")}.</p>`;
}

/** A built-in page for this address, if there is one. */
export function getDefaultPage(slug: string, info: Info = DEFAULT_SETTINGS): StaticPage | null {
  const make = DEFAULT_PAGES[String(slug).toLowerCase()];
  return make ? { ...make(info), updatedAt: new Date(0).toISOString() } : null;
}

export const DEFAULT_PAGE_SLUGS = Object.keys(DEFAULT_PAGES);
