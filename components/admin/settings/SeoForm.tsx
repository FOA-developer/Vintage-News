"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ExternalLink, ImagePlus, X } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary-url";
import { saveSeoSettings } from "@/lib/settings/actions";
import type { SiteSettings } from "@/lib/settings/types";
import { siteConfig } from "@/lib/site";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { Notice } from "@/components/admin/ui/Notice";
import { btnSecondary, helpText, input, label, textarea, wpLink } from "@/components/admin/ui/styles";
import { SaveBar, Section, useUnsavedWarning } from "./shared";

type Seo = SiteSettings["seo"];

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className={`text-[12.5px] ${length > max ? "font-semibold text-wp-error" : "text-muted"}`}>
      {length}/{max}
    </span>
  );
}

function Toggle({
  id,
  checked,
  onChange,
  title,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-brand-green"
      />
      <span>
        <span className="block text-[14.5px] font-semibold">{title}</span>
        <span className="block text-[13px] text-muted">{children}</span>
      </span>
    </label>
  );
}

export function SeoForm({ initial, tagline, description }: { initial: Seo; tagline: string; description: string }) {
  const router = useRouter();
  const [seo, setSeo] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const dirty = JSON.stringify(seo) !== saved;
  useUnsavedWarning(dirty);
  const set = (patch: Partial<Seo>) => setSeo((s) => ({ ...s, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await saveSeoSettings({ seo });
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!res.ok) return setNotice({ type: "error", text: res.error });
    setSaved(JSON.stringify(seo));
    setNotice({ type: "success", text: "SEO settings saved." });
    router.refresh();
  };

  const host = siteConfig.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const shownTitle = seo.homeTitle || `${siteConfig.name} | ${tagline}`;
  const shownDesc = seo.homeDescription || description;
  const sitemap = `${siteConfig.url.replace(/\/$/, "")}/sitemap.xml`;

  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-5">
      {notice && (
        <Notice type={notice.type} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}
      {seo.discourageSearch && (
        <Notice type="error">
          <strong>Search engines are being asked not to list this site.</strong> Untick “Discourage search engines”
          below when the site goes live.
        </Notice>
      )}

      <Section
        title="Homepage on Google"
        description="How the homepage appears in Google results. Each article uses its own title and description from the SEO box in the post editor."
      >
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="seo-home-title" className={`${label} mb-0`}>
              Homepage title
            </label>
            <Counter length={seo.homeTitle.length} max={60} />
          </div>
          <input
            id="seo-home-title"
            value={seo.homeTitle}
            onChange={(e) => set({ homeTitle: e.target.value })}
            placeholder={`${siteConfig.name} | ${tagline}`}
            className={input}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="seo-home-desc" className={`${label} mb-0`}>
              Homepage description
            </label>
            <Counter length={seo.homeDescription.length} max={160} />
          </div>
          <textarea
            id="seo-home-desc"
            rows={3}
            value={seo.homeDescription}
            onChange={(e) => set({ homeDescription: e.target.value })}
            placeholder={description}
            className={textarea}
          />
          <p className={helpText}>Leave empty to use the site description from Settings.</p>
        </div>
        <div>
          <p className={label}>Google preview</p>
          <div className="rounded-lg border border-admin-border bg-white p-3.5 font-[arial,sans-serif]">
            <p className="truncate text-[13px] text-[#202124]">{host}</p>
            <p className="mt-0.5 line-clamp-2 text-[18px] leading-snug text-[#1a0dab]">{shownTitle}</p>
            <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-[#4d5156]">{shownDesc}</p>
          </div>
        </div>
      </Section>

      <Section
        title="Default share image"
        description="Shown when the homepage, or a post without a featured image, is shared on WhatsApp, Facebook or X. Best size: 1200 × 630 pixels."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex aspect-[1200/630] w-full items-center justify-center overflow-hidden rounded-lg border border-admin-border bg-zinc-50 sm:w-72">
            {seo.shareImage.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary preview
              <img
                src={cldUrl(seo.shareImage.url, "w_600,h_315,c_fill,g_auto,f_auto,q_auto")}
                alt={seo.shareImage.alt}
                className="size-full object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- the logo is used when nothing is chosen
              <img src={siteConfig.logo} alt="" className="size-24 rounded-full object-cover opacity-80" />
            )}
          </div>
          <div className="space-y-2">
            {!seo.shareImage.url && <p className="text-[13.5px] text-muted">Nothing chosen: the logo is used.</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPicker(true)} className={btnSecondary}>
                <ImagePlus className="size-4" />
                {seo.shareImage.url ? "Change image" : "Choose image"}
              </button>
              {seo.shareImage.url && (
                <button
                  type="button"
                  onClick={() => set({ shareImage: { url: "", publicId: "", alt: "" } })}
                  className={btnSecondary}
                >
                  <X className="size-4" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
        <MediaPicker
          open={picker}
          onClose={() => setPicker(false)}
          onSelect={(m) => {
            set({ shareImage: { url: m.url, publicId: m.publicId, alt: m.alt } });
            setPicker(false);
          }}
          title="Default share image"
          buttonLabel="Use this image"
        />
      </Section>

      <Section title="Search engines">
        <Toggle
          id="seo-discourage"
          checked={seo.discourageSearch}
          onChange={(discourageSearch) => set({ discourageSearch })}
          title="Discourage search engines from indexing this site"
        >
          Use while the site is being prepared. It is up to search engines to honour this request.
        </Toggle>
        {seo.discourageSearch && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            While this is ticked, new stories won’t show up on Google.
          </p>
        )}
        <Toggle
          id="seo-noindex-tags"
          checked={seo.noindexTags}
          onChange={(noindexTags) => set({ noindexTags })}
          title="Hide tag pages from Google"
        >
          Tag pages often repeat the same stories as category pages. Hiding them keeps Google focused on your articles.
        </Toggle>
      </Section>

      <Section
        title="Site verification"
        description="Prove to Google and Bing that you own the site, to see search statistics in Google Search Console and Bing Webmaster Tools."
      >
        <div>
          <label htmlFor="seo-google" className={label}>
            Google verification code
          </label>
          <input
            id="seo-google"
            value={seo.googleVerification}
            onChange={(e) => set({ googleVerification: e.target.value })}
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Paste the code or the whole <meta> tag"
            className={`${input} font-mono`}
          />
          <p className={helpText}>
            In Google Search Console choose <strong>HTML tag</strong> as the verification method and paste it here.
          </p>
        </div>
        <div>
          <label htmlFor="seo-bing" className={label}>
            Bing verification code
          </label>
          <input
            id="seo-bing"
            value={seo.bingVerification}
            onChange={(e) => set({ bingVerification: e.target.value })}
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Paste the code or the whole <meta> tag"
            className={`${input} font-mono`}
          />
        </div>
      </Section>

      <Section
        title="Sitemap"
        description="A list of every story, category and page that search engines read to find new content. It updates automatically."
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px]">
          <code className="rounded bg-zinc-100 px-2 py-1 text-[13px] break-all">{sitemap}</code>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener"
            className={`${wpLink} inline-flex min-h-9 items-center gap-1`}
          >
            Open sitemap <ExternalLink className="size-3.5" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener"
            className={`${wpLink} inline-flex min-h-9 items-center gap-1`}
          >
            robots.txt <ExternalLink className="size-3.5" />
          </a>
        </div>
        <p className={helpText}>Submit this address in Google Search Console under “Sitemaps”.</p>
      </Section>

      <SaveBar busy={busy} dirty={dirty} />
    </form>
  );
}
