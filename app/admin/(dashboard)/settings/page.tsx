import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { SettingsForm } from "@/components/admin/settings/SettingsForm";
import { requireUser } from "@/lib/auth/session";
import { getCategoryOptions } from "@/lib/posts/queries";
import { readSettings } from "@/lib/settings/get";

export const metadata: Metadata = { title: "Settings" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Change how the website presents itself. Tap <strong>Save Changes</strong> when you’re done; the website
          updates straight away.
        </p>
        <ul>
          <li>
            <strong>Contact details</strong> appear in the footer and on the About Us page.
          </li>
          <li>
            <strong>Social media</strong>: icons only appear for accounts you fill in.
          </li>
          <li>
            <strong>Main menu</strong> and <strong>Homepage sections</strong>: add, remove and reorder categories with
            the arrows.
          </li>
        </ul>
      </>
    ),
  },
];

export default async function SettingsPage() {
  await requireUser("manage_options");
  const [settings, categories] = await Promise.all([readSettings(), getCategoryOptions()]);
  const opt = (c: { slug: string; name: string }) => ({ slug: c.slug, name: c.name });
  return (
    <AdminPage title="Settings" help={help} helpSidebar={<HelpSidebar />}>
      <SettingsForm
        initial={{
          general: settings.general,
          contact: settings.contact,
          social: settings.social,
          reading: settings.reading,
        }}
        topCategories={categories.filter((c) => c.depth === 0).map(opt)}
        allCategories={categories.map((c) => ({ slug: c.slug, name: `${"— ".repeat(c.depth)}${c.name}` }))}
      />
    </AdminPage>
  );
}
