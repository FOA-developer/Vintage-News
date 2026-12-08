import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { DashboardBoxes, DashboardScreenOptions } from "@/components/admin/dashboard/DashboardBoxes";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/dashboard/queries";
import { getLatest } from "@/lib/public/queries";

export const metadata: Metadata = { title: "Dashboard" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Welcome to your Dashboard! This is the screen you see when you log in. From here you can reach every part of
          the admin.
        </p>
        <p>
          Use <strong>Screen Options</strong> (top right) to choose which boxes are shown. Your choice is remembered on
          this device.
        </p>
      </>
    ),
  },
  {
    title: "Navigation",
    content: (
      <>
        <p>The menu lists every admin screen. Sections with more options (like Posts) open up to show them.</p>
        <ul>
          <li>
            <strong>On a computer:</strong> the menu is on the left. Hover a section to see its options. Use{" "}
            <strong>Collapse menu</strong> at the bottom to shrink it to icons.
          </li>
          <li>
            <strong>On a phone:</strong> tap <strong>Menu</strong> at the bottom (or the ☰ button at the top). The
            bottom bar also has shortcuts to the Dashboard, Posts, Media and a big <strong>New Post</strong> button.
          </li>
          <li>
            <strong>+ New</strong> in the top bar adds a post, image, page or user from any screen.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Quick Draft",
    content: (
      <p>
        Jot down an idea with <strong>Quick Draft</strong>: type a title and a few notes and tap{" "}
        <strong>Save Draft</strong>. Your three latest drafts appear underneath; tap one to finish it in the full
        editor.
      </p>
    ),
  },
  {
    title: "Layout",
    content: (
      <>
        <p>
          The <strong>Welcome</strong> panel has shortcuts for common tasks. Tap <strong>Dismiss</strong> to hide it;
          you can bring it back from Screen Options.
        </p>
        <p>
          <strong>At a Glance</strong> shows how many posts, drafts and categories the site has; tap a number to open
          that list. <strong>Recent Posts</strong> lists stories publishing soon and the latest published.
        </p>
        <p>
          <strong>Live on your site</strong> shows the six newest published stories the way readers see them, with their
          photo, section and summary. Tap <strong>View</strong> to open the story on the site.
        </p>
      </>
    ),
  },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const [data, livePosts] = await Promise.all([getDashboardData(user), getLatest(6)]);
  return (
    <AdminPage title="Dashboard" screenOptions={<DashboardScreenOptions />} help={help} helpSidebar={<HelpSidebar />}>
      <DashboardBoxes
        firstName={user.name.split(" ")[0]}
        canManageCategories={can(user.role, "manage_categories")}
        canUpload={can(user.role, "upload_files")}
        data={data}
        livePosts={livePosts}
      />
    </AdminPage>
  );
}
