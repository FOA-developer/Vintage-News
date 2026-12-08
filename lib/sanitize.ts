import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Clean post HTML from the editor before it is saved. Only the formatting the editor can
 * produce is kept; scripts, event handlers, styles and unknown embeds are removed.
 */
const POST_HTML: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s",
    "a", "ul", "ol", "li", "blockquote", "hr", "img", "figure", "figcaption", "div", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title", "width", "height"],
    div: ["data-youtube-video"],
    iframe: ["src", "width", "height", "allowfullscreen", "allow", "frameborder", "title"],
    ol: ["start"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"], iframe: ["https"] },
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com"],
  allowProtocolRelative: false,
  transformTags: {
    // Links that open a new tab must not give the new page access to ours.
    a: (tagName, attribs) => {
      const out: Record<string, string> = { href: attribs.href ?? "" };
      if (attribs.target === "_blank") {
        out.target = "_blank";
        out.rel = "noopener noreferrer";
      } else if (attribs.rel) {
        out.rel = attribs.rel;
      }
      return { tagName, attribs: out };
    },
    b: "strong",
    i: "em",
  },
  exclusiveFilter: (frame) =>
    // Drop empty links and iframes that aren't YouTube embeds (allowedIframeHostnames already strips src).
    (frame.tag === "a" && !frame.attribs.href) || (frame.tag === "iframe" && !frame.attribs.src),
};

export function sanitizePostHtml(html: string): string {
  return sanitizeHtml(html, POST_HTML).trim();
}

/** Strip all tags (titles, excerpts, SEO fields). */
export function plainText(input: string): string {
  return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
