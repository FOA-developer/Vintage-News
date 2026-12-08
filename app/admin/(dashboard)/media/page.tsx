import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { MediaLibrary } from "@/components/admin/media/MediaLibrary";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { listLibrary } from "@/lib/media/actions";

export const metadata: Metadata = { title: "Media Library" };

const help = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          All the images uploaded to the site. Tap an image to see its details, change its alternative text, copy its
          link, see which posts use it, or delete it.
        </p>
        <p>
          Tap <strong>Add Media File</strong> to upload. On a phone you can take a photo or choose from your gallery;
          big photos are made smaller automatically to save data.
        </p>
      </>
    ),
  },
  {
    title: "Deleting",
    content: (
      <p>
        Use <strong>Bulk select</strong> to delete several images at once. Deleting is permanent. Posts that used a
        deleted image as their featured image show a placeholder instead. Authors can only edit and delete the images
        they uploaded.
      </p>
    ),
  },
];

type Props = { searchParams: Promise<{ item?: string }> };

export default async function MediaPage({ searchParams }: Props) {
  const user = await requireUser("upload_files");
  const { item } = await searchParams;
  const initial = await listLibrary({ page: 1 });
  return (
    <AdminPage title="Media Library" help={help} helpSidebar={<HelpSidebar />}>
      <MediaLibrary
        initial={initial}
        me={{ id: user.id, name: user.name }}
        canEditOthers={can(user.role, "edit_others_posts")}
        openId={typeof item === "string" ? item : undefined}
      />
    </AdminPage>
  );
}
