import type { Metadata } from "next";
import { AdminPage, HelpSidebar } from "@/components/admin/AdminPage";
import { UploadScreen } from "@/components/admin/media/UploadScreen";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Upload New Media" };

const help = [
  {
    title: "Overview",
    content: (
      <p>
        Tap <strong>Select Files</strong> to take a photo or choose images from your gallery (on a computer you can also
        drag them in). Several at once is fine. Then tap <strong>Edit</strong> to add alternative text.
      </p>
    ),
  },
];

export default async function NewMediaPage() {
  await requireUser("upload_files");
  return (
    <AdminPage title="Upload New Media" help={help} helpSidebar={<HelpSidebar />}>
      <UploadScreen />
    </AdminPage>
  );
}
