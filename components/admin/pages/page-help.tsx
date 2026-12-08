import type { HelpTab } from "@/components/admin/ScreenMeta";

export const pageEditorHelp: HelpTab[] = [
  {
    title: "Overview",
    content: (
      <>
        <p>
          Type the title, then the text. The toolbar adds headings, bold, lists, quotes, links, images and videos. Tap{" "}
          <strong>Edit</strong> next to the permalink to change the page’s address.
        </p>
        <p>
          <strong>Save Draft</strong> keeps it private; <strong>Publish</strong> puts it on the site.{" "}
          <strong>Update</strong> saves changes to a published page.
        </p>
      </>
    ),
  },
  {
    title: "SEO",
    content: (
      <p>
        The <strong>SEO</strong> box sets the title and description shown on Google and when the page is shared. Leave
        them empty to use the page title and its first paragraph.
      </p>
    ),
  },
];
