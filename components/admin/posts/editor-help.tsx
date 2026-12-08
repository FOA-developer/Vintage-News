import type { HelpTab } from "@/components/admin/ScreenMeta";

export const editorHelp: HelpTab[] = [
  {
    title: "Writing a post",
    content: (
      <>
        <p>
          Type the <strong>title</strong> at the top, then write your story in the big box. The toolbar adds headings,
          bold and italic text, lists, quotes, links, images and YouTube videos.
        </p>
        <p>
          The <strong>permalink</strong> (web address) is made from the title. Tap <strong>Edit</strong> next to it to
          change it before publishing.
        </p>
      </>
    ),
  },
  {
    title: "Publishing",
    content: (
      <>
        <ul>
          <li>
            <strong>Save Draft</strong> keeps the post private so you can finish it later.
          </li>
          <li>
            <strong>Preview</strong> shows how the story will look, in a new tab.
          </li>
          <li>
            <strong>Publish</strong> puts it on the site. To publish later, pick a future date and time first; the
            button changes to <strong>Schedule</strong>.
          </li>
          <li>
            Authors see <strong>Submit for Review</strong> instead; an editor then publishes the post.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Saving & safety",
    content: (
      <>
        <p>
          Drafts are saved automatically every 30 seconds. A copy of your work is also kept on this device, so a dropped
          connection won&apos;t lose your writing.
        </p>
        <p>If you try to leave with unsaved changes, you&apos;ll be asked to confirm.</p>
      </>
    ),
  },
  {
    title: "Boxes",
    content: (
      <p>
        <strong>Categories</strong>, <strong>Tags</strong>, <strong>Featured image</strong>, <strong>Excerpt</strong>,{" "}
        <strong>SEO</strong> and <strong>Story options</strong> are shown beside the editor (below it on phones). Use{" "}
        <strong>Screen Options</strong> to hide the ones you don&apos;t use. Tap a box&apos;s title to fold it away.
      </p>
    ),
  },
];
