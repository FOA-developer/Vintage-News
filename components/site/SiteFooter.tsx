import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getNavigation } from "@/lib/public/queries";
import { getSettings } from "@/lib/settings/get";
import { phoneHref } from "@/lib/settings/types";
import { siteConfig } from "@/lib/site";
import { termPath } from "@/lib/terms/types";
import { BrandLogo } from "@/components/BrandLogo";
import { Newsletter } from "./Newsletter";
import { SocialLinks } from "./SocialIcons";

const heading = "mb-3 text-[13px] font-bold tracking-[0.12em] text-brand-gold uppercase";
const link = "inline-flex min-h-9 items-center text-[14.5px] text-white/80 hover:text-white hover:underline";

export async function SiteFooter() {
  const [nav, { general, contact, social }] = await Promise.all([getNavigation(), getSettings()]);
  const sections = [...nav.main, ...nav.more];
  return (
    <footer className="mt-12 bg-[#0f3a1b] text-white">
      <div className="h-1 bg-brand-gold" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_0.8fr_1.2fr]">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo size={64} />
            <span>
              <span className="block font-headline text-xl leading-tight font-bold">{siteConfig.name}</span>
              <span className="block font-headline text-[14px] text-white/70 italic">{general.tagline}</span>
            </span>
          </Link>
          <ul className="mt-5 space-y-2 text-[14px] text-white/80">
            {contact.address && (
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden="true" />
                {contact.address}
              </li>
            )}
            {contact.phone && (
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden="true" />
                <a href={`tel:${phoneHref(contact.phone)}`} className="inline-block py-1.5 hover:underline">
                  {contact.phone}
                </a>
              </li>
            )}
            {contact.email && (
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden="true" />
                <a href={`mailto:${contact.email}`} className="inline-block py-1.5 break-all hover:underline">
                  {contact.email}
                </a>
              </li>
            )}
          </ul>
          <SocialLinks
            social={social}
            className="mt-5 gap-2"
            itemClassName="inline-flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-brand-gold hover:text-ink"
          />
        </div>

        <nav aria-label="Footer sections">
          <h2 className={heading}>Sections</h2>
          <ul className="grid grid-cols-2 gap-x-4">
            {sections.map((c) => (
              <li key={c.slug}>
                <Link href={termPath("category", c.slug)} className={link}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Company">
          <h2 className={heading}>Company</h2>
          <ul>
            <li>
              <Link href="/about" className={link}>
                About Us
              </Link>
            </li>
            <li>
              <a href="#newsletter" className={link}>
                Newsletter
              </a>
            </li>
          </ul>
        </nav>

        <Newsletter variant="footer" />
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-[13px] text-white/60 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>
          <p>{general.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
