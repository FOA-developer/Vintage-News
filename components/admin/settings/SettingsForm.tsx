"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveGeneralSettings } from "@/lib/settings/actions";
import type { SiteSettings } from "@/lib/settings/types";
import { siteConfig } from "@/lib/site";
import {
  FacebookIcon,
  InstagramIcon,
  TelegramIcon,
  WhatsappIcon,
  XIcon,
  YoutubeIcon,
} from "@/components/site/SocialIcons";
import { Notice } from "@/components/admin/ui/Notice";
import { helpText, input, label, textarea } from "@/components/admin/ui/styles";
import { OrderedPicker } from "./OrderedPicker";
import { SaveBar, Section, useUnsavedWarning } from "./shared";

type Values = Pick<SiteSettings, "general" | "contact" | "social" | "reading">;
type Option = { slug: string; name: string };

const SOCIAL_FIELDS: {
  key: keyof Values["social"];
  label: string;
  placeholder: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "facebook", label: "Facebook page", placeholder: "https://www.facebook.com/yourpage", Icon: FacebookIcon },
  { key: "x", label: "X (Twitter)", placeholder: "https://x.com/yourhandle", Icon: XIcon },
  { key: "instagram", label: "Instagram", placeholder: "https://www.instagram.com/yourhandle", Icon: InstagramIcon },
  { key: "youtube", label: "YouTube", placeholder: "https://www.youtube.com/@yourchannel", Icon: YoutubeIcon },
  {
    key: "whatsappChannel",
    label: "WhatsApp Channel",
    placeholder: "https://whatsapp.com/channel/…",
    Icon: WhatsappIcon,
  },
  { key: "telegram", label: "Telegram", placeholder: "https://t.me/yourchannel", Icon: TelegramIcon },
];

export function SettingsForm({
  initial,
  topCategories,
  allCategories,
}: {
  initial: Values;
  topCategories: Option[];
  allCategories: Option[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const dirty = JSON.stringify(values) !== saved;
  useUnsavedWarning(dirty);

  const set = <G extends keyof Values>(group: G, patch: Partial<Values[G]>) =>
    setValues((v) => ({ ...v, [group]: { ...v[group], ...patch } }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await saveGeneralSettings(values);
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setSaved(JSON.stringify(values));
    setNotice({ type: "success", text: "Settings saved. The website shows the changes straight away." });
    router.refresh();
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-5">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <nav
        aria-label="Jump to section"
        className="-mx-1 flex gap-1 overflow-x-auto px-1 text-[13.5px] whitespace-nowrap"
      >
        {[
          ["#identity", "Site identity"],
          ["#contact", "Contact"],
          ["#social", "Social media"],
          ["#menu", "Menu"],
          ["#homepage", "Homepage"],
        ].map(([href, text]) => (
          <a
            key={href}
            href={href}
            className="inline-flex min-h-9 items-center rounded-full border border-admin-border bg-white px-3.5 text-zinc-700 hover:border-brand-green hover:text-brand-green"
          >
            {text}
          </a>
        ))}
      </nav>

      <Section id="identity" title="Site identity">
        <div>
          <p className={label}>Site title</p>
          <p className="text-[15px] font-semibold">{siteConfig.name}</p>
          <p className={helpText}>The name and logo are part of the brand and are set by the developer.</p>
        </div>
        <div>
          <label htmlFor="set-tagline" className={label}>
            Tagline
          </label>
          <input
            id="set-tagline"
            value={values.general.tagline}
            onChange={(e) => set("general", { tagline: e.target.value })}
            className={input}
          />
          <p className={helpText}>Shown under the name in the footer and in the browser tab on the homepage.</p>
        </div>
        <div>
          <label htmlFor="set-description" className={label}>
            Site description
          </label>
          <textarea
            id="set-description"
            rows={3}
            value={values.general.description}
            onChange={(e) => set("general", { description: e.target.value })}
            className={textarea}
          />
          <p className={helpText}>One or two sentences about the site, used by Google and when the site is shared.</p>
        </div>
      </Section>

      <Section
        id="contact"
        title="Contact details"
        description="Shown in the website footer and on the About Us page. Leave a field empty to hide it."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="set-phone" className={label}>
              Phone number
            </label>
            <input
              id="set-phone"
              type="tel"
              inputMode="tel"
              value={values.contact.phone}
              onChange={(e) => set("contact", { phone: e.target.value })}
              placeholder="0907 144 1204"
              className={input}
            />
          </div>
          <div>
            <label htmlFor="set-email" className={label}>
              Email address
            </label>
            <input
              id="set-email"
              type="email"
              inputMode="email"
              autoCapitalize="off"
              value={values.contact.email}
              onChange={(e) => set("contact", { email: e.target.value })}
              className={input}
            />
          </div>
        </div>
        <div>
          <label htmlFor="set-address" className={label}>
            Address
          </label>
          <input
            id="set-address"
            value={values.contact.address}
            onChange={(e) => set("contact", { address: e.target.value })}
            placeholder="e.g. 12 Example Street, Ikeja, Lagos"
            className={input}
          />
        </div>
      </Section>

      <Section
        id="social"
        title="Social media"
        description="Paste the full address of each account. Icons only appear on the website for accounts you fill in. The WhatsApp Channel and Telegram links also add a “Stay connected” banner to the homepage."
      >
        {SOCIAL_FIELDS.map(({ key, label: text, placeholder, Icon }) => (
          <div key={key}>
            <label htmlFor={`set-${key}`} className={`${label} flex items-center gap-2`}>
              <Icon className="size-4 text-zinc-600" />
              {text}
            </label>
            <input
              id={`set-${key}`}
              type="url"
              inputMode="url"
              autoCapitalize="off"
              spellCheck={false}
              value={values.social[key]}
              onChange={(e) => set("social", { [key]: e.target.value })}
              placeholder={placeholder}
              className={input}
            />
          </div>
        ))}
      </Section>

      <Section
        id="menu"
        title="Main menu"
        description="The sections in the green menu bar, in order. Every other top-level category is listed under “More”. Keep it to about 7 so it fits on one line."
      >
        <OrderedPicker
          value={values.reading.mainNav}
          onChange={(mainNav) => set("reading", { mainNav })}
          options={topCategories}
          addLabel="Add a section to the menu"
          emptyText="No sections in the menu: everything is under “More”."
        />
      </Section>

      <Section
        id="homepage"
        title="Homepage sections"
        description="The category blocks shown on the homepage under Top News, in order. Categories with no stories are skipped."
      >
        <OrderedPicker
          value={values.reading.homeSections}
          onChange={(homeSections) => set("reading", { homeSections })}
          options={allCategories}
          addLabel="Add a homepage section"
          emptyText="No category blocks: the homepage shows only Top News and Latest News."
        />
      </Section>

      <SaveBar busy={busy} dirty={dirty} />
    </form>
  );
}
