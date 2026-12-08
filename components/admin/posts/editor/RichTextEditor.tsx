"use client";

import { useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  SquarePlay as YoutubeIcon,
} from "lucide-react";
import { cldUrl } from "@/lib/cloudinary-url";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { Modal } from "@/components/admin/ui/Modal";
import { btnPrimary, btnSecondary, helpText, input, label } from "@/components/admin/ui/styles";

type Props = { initialContent: string; onChange: (html: string) => void; canUpload: boolean };

export function RichTextEditor({ initialContent, onChange, canUpload }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          HTMLAttributes: { rel: null, target: null },
        },
      }),
      Image.configure({ inline: false }),
      Youtube.configure({ nocookie: true, width: 640, height: 360, modestBranding: true, rel: 0 }),
      Placeholder.configure({ placeholder: "Start writing your story…" }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "post-content min-h-[45vh] px-4 py-5 sm:px-6",
        "aria-label": "Post content",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  return (
    <div className="rounded-xl border border-admin-border bg-white shadow-[0_1px_2px_rgba(16,32,26,0.04)]">
      {editor ? (
        <Toolbar editor={editor} canUpload={canUpload} />
      ) : (
        <div className="h-[57px] border-b border-admin-border" />
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, canUpload }: { editor: Editor; canUpload: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive("heading", { level: 2 })
        ? "h2"
        : e.isActive("heading", { level: 3 })
          ? "h3"
          : e.isActive("heading", { level: 4 })
            ? "h4"
            : "p",
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const [dialog, setDialog] = useState<"link" | "video" | "image" | null>(null);
  const chain = () => editor.chain().focus();

  const setBlock = (v: string) => {
    if (v === "p") chain().setParagraph().run();
    else
      chain()
        .setHeading({ level: Number(v.slice(1)) as 2 | 3 | 4 })
        .run();
  };

  return (
    <>
      <div
        role="toolbar"
        aria-label="Formatting"
        className="sticky top-14 z-20 flex items-center gap-0.5 overflow-x-auto rounded-t-xl border-b border-admin-border bg-white/95 p-1.5 backdrop-blur [scrollbar-width:none]"
      >
        <label className="sr-only" htmlFor="block-type">
          Text style
        </label>
        <select
          id="block-type"
          value={s.block}
          onChange={(e) => setBlock(e.target.value)}
          className="mr-1 h-11 shrink-0 rounded-lg border border-zinc-200 bg-white pr-7 pl-2.5 text-base outline-none focus:border-brand-green sm:h-10 sm:text-sm"
        >
          <option value="p">Paragraph</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
        </select>
        <Btn label="Bold" active={s.bold} onClick={() => chain().toggleBold().run()} icon={<Bold />} />
        <Btn label="Italic" active={s.italic} onClick={() => chain().toggleItalic().run()} icon={<Italic />} />
        <Btn
          label="Underline"
          active={s.underline}
          onClick={() => chain().toggleUnderline().run()}
          icon={<UnderlineIcon />}
        />
        <Btn
          label="Strikethrough"
          active={s.strike}
          onClick={() => chain().toggleStrike().run()}
          icon={<Strikethrough />}
        />
        <Sep />
        <Btn label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()} icon={<List />} />
        <Btn
          label="Numbered list"
          active={s.ordered}
          onClick={() => chain().toggleOrderedList().run()}
          icon={<ListOrdered />}
        />
        <Btn label="Quote" active={s.quote} onClick={() => chain().toggleBlockquote().run()} icon={<Quote />} />
        <Btn label="Divider line" onClick={() => chain().setHorizontalRule().run()} icon={<Minus />} />
        <Sep />
        <Btn label="Link" active={s.link} onClick={() => setDialog("link")} icon={<Link2 />} />
        {canUpload && <Btn label="Add image" onClick={() => setDialog("image")} icon={<ImageIcon />} />}
        <Btn label="Embed YouTube video" onClick={() => setDialog("video")} icon={<YoutubeIcon />} />
        <Sep />
        <Btn label="Undo" disabled={!s.canUndo} onClick={() => chain().undo().run()} icon={<Undo2 />} />
        <Btn label="Redo" disabled={!s.canRedo} onClick={() => chain().redo().run()} icon={<Redo2 />} />
      </div>

      {dialog === "link" && <LinkDialog editor={editor} onClose={() => setDialog(null)} />}
      {dialog === "video" && <VideoDialog editor={editor} onClose={() => setDialog(null)} />}
      <MediaPicker
        open={dialog === "image"}
        onClose={() => setDialog(null)}
        title="Add image"
        buttonLabel="Insert into post"
        onSelect={(m) => {
          chain()
            .setImage({ src: cldUrl(m.url, "f_auto,q_auto,c_limit,w_1600"), alt: m.alt })
            .run();
          setDialog(null);
        }}
      />
    </>
  );
}

function Btn({
  label: text,
  icon,
  onClick,
  active = false,
  disabled = false,
}: {
  label: string;
  icon: React.ReactElement;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={text}
      title={text}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault() /* keep the editor's selection */}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition sm:size-10 [&_svg]:size-[19px] ${
        active ? "bg-brand-green text-white" : "text-zinc-700 hover:bg-zinc-100 hover:text-ink"
      } disabled:pointer-events-none disabled:opacity-35`}
    >
      {icon}
    </button>
  );
}

const Sep = () => <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-zinc-200" />;

function LinkDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const current = editor.getAttributes("link") as { href?: string; target?: string };
  const [url, setUrl] = useState(current.href ?? "");
  const [newTab, setNewTab] = useState(current.target === "_blank");
  const [text, setText] = useState("");
  const hasSelection = !editor.state.selection.empty || !!current.href;

  const apply = () => {
    let href = url.trim();
    if (!href) return;
    if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href)) href = `https://${href}`;
    const attrs = { href, target: newTab ? "_blank" : null };
    if (hasSelection) {
      editor.chain().focus().extendMarkRange("link").setLink(attrs).run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({ type: "text", text: text.trim() || href, marks: [{ type: "link", attrs }] })
        .run();
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={current.href ? "Edit link" : "Insert link"}
      size="sm"
      footer={
        <>
          {current.href && (
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                onClose();
              }}
              className={`${btnSecondary} mr-auto text-red-700`}
            >
              Remove link
            </button>
          )}
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={apply} disabled={!url.trim()} className={btnPrimary}>
            {current.href ? "Update" : "Add link"}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="link-url" className={label}>
            URL
          </label>
          <input
            id="link-url"
            type="url"
            inputMode="url"
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            className={input}
          />
        </div>
        {!hasSelection && (
          <div>
            <label htmlFor="link-text" className={label}>
              Link text
            </label>
            <input id="link-text" value={text} onChange={(e) => setText(e.target.value)} className={input} />
            <p className={helpText}>Tip: select some words first, then tap Link, to turn them into a link.</p>
          </div>
        )}
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={newTab}
            onChange={(e) => setNewTab(e.target.checked)}
            className="size-[18px] accent-brand-green"
          />
          Open in a new tab
        </label>
      </form>
    </Modal>
  );
}

function VideoDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const apply = () => {
    const ok = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    if (!ok) setError("That doesn't look like a YouTube link. Copy the link from YouTube's Share button.");
    else onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Embed YouTube video"
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={apply} disabled={!url.trim()} className={btnPrimary}>
            Embed video
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        <label htmlFor="video-url" className={label}>
          YouTube link
        </label>
        <input
          id="video-url"
          type="url"
          inputMode="url"
          autoFocus
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError("");
          }}
          placeholder="https://youtu.be/…"
          className={input}
        />
        {error ? (
          <p className="mt-1.5 text-[13px] text-red-700">{error}</p>
        ) : (
          <p className={helpText}>Paste a link to a YouTube video or Short.</p>
        )}
      </form>
    </Modal>
  );
}
