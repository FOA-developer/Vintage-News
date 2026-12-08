import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { SeoForm } from "@/components/admin/settings/SeoForm";
import { requireUser } from "@/lib/auth/session";
import { readSettings } from "@/lib/settings/get";

export const metadata: Metadata = { title: "SEO" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          SEO (search engine optimisation) controls how the site appears on Google and when it’s shared on WhatsApp,
          Facebook and X.
        </p>
        <p>
          Every article also has its own <strong>SEO</strong> box in the post editor. Here you set the homepage and the
          site-wide options.
        </p>
      </>
    ),
  },
  {
    title: "Google Search Console",
    content: (
      <p>
        Add the site in Google Search Console, choose the <strong>HTML tag</strong> method, paste the code under{" "}
        <strong>Site verification</strong> and save. Then submit the sitemap address shown at the bottom.
      </p>
    ),
  },
];

export default async function SeoPage() {
  await requireUser("manage_options");
  const settings = await readSettings();
  return (
    <AdminPage title="SEO" help={help} helpSidebar={<HelpSidebar />}>
      <SeoForm initial={settings.seo} tagline={settings.general.tagline} description={settings.general.description} />
    </AdminPage>
  );
}
