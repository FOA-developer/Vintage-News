# Vintage Nigerian News — News Website + Custom CMS

You're building a full news website and its own admin panel (CMS) for a client, **Vintage Nigerian News**. Read this whole file before writing any code. Work in phases (see "Build order"), and stop at the end of each phase so I can review.

## 1. Project summary

- **Public site:** a news website that uses the layout of https://thesun.ng/ (homepage structure, header, section blocks, article pages). Recreate the **layout and behaviour** only. Use our own brand, colours and content. Never copy The Sun's logo, images, text or code.
- **Admin (CMS):** a custom admin that looks and works like the **WordPress admin** (wp-admin). This is NOT WordPress. We build it ourselves in Next.js.
- **Mobile-first admin:** the client writes and publishes posts from her phone, so every admin screen must work well on a phone (360–430px wide) first, then scale up to desktop.
- **Out of scope:** hosting, domain, deployment.

## 2. Brand

- **Name:** Vintage Nigerian News
- **Tagline:** "Credible News as it Happens."
- **Logo:** `/public/brand/logo.jpeg` (round badge: microphone, Nigerian flag, green and cream banner). Use it in the site header, footer, admin login page and as the favicon source.
- **Colours** (taken from the logo; I'll confirm exact hex codes with the client, so keep them all in one theme file / CSS variables):
  - Primary green (deep): `#1B6B2F`
  - Green (bright, hover/accents): `#2E8B3E`
  - White: `#FFFFFF`
  - Cream (logo banner): `#F3E9D2`
  - Gold accent (thin borders/details only): `#C9A04A`
  - Text: near-black `#111111`, muted grey `#6B6B6B`
- **Style:** clean newspaper look. Serif font for headlines (e.g. a classic newspaper serif), sans-serif for body and UI. Green nav bar, white page background.

## 3. Tech stack

- **Next.js** (App Router, TypeScript): server-rendered public site + admin + API routes in one codebase
- **MongoDB Atlas** with **Mongoose** for all data
- **Cloudinary** for image uploads. MongoDB stores only the image URL, public ID and alt text, never the image itself
- **Auth:** email + password, passwords hashed with **bcrypt**. Use Auth.js (NextAuth) with credentials, or secure HTTP-only cookie sessions / JWT
- **Rich text editor:** **TipTap**. Sanitize HTML on save (e.g. `sanitize-html` or DOMPurify on the server)
- **Styling:** Tailwind CSS
- All secrets in `.env.local` (`MONGODB_URI`, `CLOUDINARY_*`, `AUTH_SECRET`, etc.). Create a `.env.example` with empty values. Never commit real secrets.

## 4. Data models (Mongoose)

- **User:** name, email (unique), passwordHash, role (`administrator`, `editor`, `author`), avatarUrl, createdAt
- **Post:** title, slug (unique), content (sanitized HTML), excerpt, featuredImage {url, publicId, alt}, status (`publish`, `draft`, `pending`, `trash`), author (ref User), categories [ref Category], tags [ref Tag], publishedAt, createdAt, updatedAt, seo {metaTitle, metaDescription}, isFeatured, isBreaking
- **Category:** name, slug (unique), description, parent (optional ref Category)
- **Tag:** name, slug (unique), description
- **Media:** url, publicId, alt, width, height, uploadedBy, createdAt
- **Page:** title, slug, content, status (later phase)

**Performance (about 20,000 posts expected):**
- Index Post on: `slug` (unique), `status + publishedAt`, `categories + status + publishedAt`, `tags`, `author`, and a text index on `title` for admin search
- Always paginate on the server (20 per page in admin). Never load all posts
- Use `.lean()` and select only the fields a list needs

## 5. Admin layout (copy WordPress admin)

- **Top bar (dark, like WP admin bar):** hamburger (toggles the side menu on mobile), site name / home link (opens the public site), search, **"+ New"** quick-add menu (Post, Media, Page, User), profile avatar with dropdown (Edit Profile, Log Out)
- **Under the top bar:** "Screen Options" and "Help" tab buttons (top right, drop-down panels like WordPress)
- **Left side menu (dark, collapsible; slides in as a drawer on mobile):**
  - Dashboard
  - Posts → All Posts, Add Post, Categories, Tags
  - Media
  - Pages
  - Comments (show the menu item now, build later)
  - SEO
  - Users
  - Settings
- Match WordPress admin look closely: grey page background, white boxes ("postboxes"), blue-ish link colour for row actions, same table and button styles. Brand green can be used for the primary buttons.

## 6. Admin screens

1. **Login + password reset**
   - Login page styled like wp-login (logo on top, centred white box)
   - "Lost your password?" flow: email a reset link with a token that expires (use a mail provider via env vars; log the link to the console in dev)
2. **Dashboard**
   - "At a Glance" box: counts of published posts, drafts, pending, pages, categories
   - "Recent Posts" box: latest 5–10 with links
   - "Quick Draft" box (title + content → saves a draft), like WordPress
3. **Posts list (All Posts)**
   - Status links at top with counts: All (n) | Published (n) | Drafts (n) | Pending (n) | Trash (n)
   - Search box, filters (by category, by date), pagination (server-side, 20 per page, show total items)
   - Table columns: checkbox, Title, Author, Categories, Tags, Date
   - Each row's title links to Edit. Row actions appear under the title (on hover on desktop, always visible on mobile): **Edit | Quick Edit | Trash | View | Share**
     - **Quick Edit:** inline form in the row (title, slug, date, categories, tags, status)
     - **Share:** open the phone's native share sheet (Web Share API) with the post URL; fall back to copy link + WhatsApp, Facebook and X links on desktop
     - In Trash view: Restore | Delete Permanently
   - **Bulk actions** dropdown: Edit, Move to Trash (Restore / Delete Permanently in Trash view)
   - On mobile, the table becomes a stacked card list like WordPress does on small screens
4. **Add/Edit Post** (the most important screen; ASSUMED SPEC, the client may adjust)
   - Title field, permalink/slug preview with Edit button
   - TipTap editor: headings, bold, italic, underline, lists, blockquote, links, image insert (upload to Cloudinary), YouTube/video embed, undo/redo. Large touch targets on mobile
   - Right sidebar boxes (stack below the editor on mobile):
     - **Publish:** Save Draft, Preview, status, visibility, publish date (immediately or schedule), Move to Trash, Publish / Update button
     - **Categories:** checkbox list + "Add New Category"
     - **Tags:** input with autocomplete + "Add"
     - **Featured Image:** upload / choose from Media library, alt text
     - **Excerpt**
     - **SEO:** meta title, meta description, preview of how it looks on Google
     - Options: Mark as Featured, Mark as Breaking News
   - Autosave drafts every ~30 seconds; warn before leaving with unsaved changes
   - Image upload from phone camera/gallery must work
5. **Categories:** WordPress-style screen: "Add New Category" form on the left (name, slug, parent, description), table of categories on the right with Edit | Quick Edit | Delete | View, plus post count. Stacks on mobile
6. **Tags:** same pattern as Categories (no parent)
7. **Media library** (later phase): grid of uploads, upload button, edit alt text, delete
8. **Users** (later phase): list, add user, edit role

**Roles:** administrator can do everything; editor manages all posts, categories, tags; author can only create/edit their own posts and submit for review (status `pending`).

## 7. Public site (layout reference: thesun.ng)

- **Header:** top line with today's date, social/follow links and search. Logo on the left. Green main nav bar below with sections (start with: Home, National, Politics, Business, Opinion, Entertainment, Sports, Columns, plus more under a "More" menu). Sticky on scroll. Hamburger menu on mobile
- **Homepage:**
  - "Top News" block: one large lead story (image + summary) plus several headlines with thumbnails
  - "Latest News" list with relative times ("2 hours ago")
  - Then repeating **category blocks**: each shows a featured story with image, then a stacked list of headlines with dates/bylines, and a "View All" link
  - "Stay connected" banner (WhatsApp channel, Telegram) between some sections
  - Newsletter signup block
  - Ad slots (placeholders) where a news site would have them
- **Article page:** category label, headline, author + date, featured image with caption, body, tags, share buttons, related posts, "Latest News" list
- **Category page and tag page:** paginated lists of posts
- **Search results page**
- **Footer:** logo, contact details (placeholder), category links, About Us, Contact, Advertise, social links, newsletter button, copyright line
- **SEO:** server-rendered pages, per-post meta tags and Open Graph tags (so WhatsApp/Facebook shares show the image and title), `sitemap.xml`, `robots.txt`, clean URLs (`/category-slug/post-slug` or `/post-slug`)
- Fast on slow mobile data: optimised images (`next/image` + Cloudinary transforms), lazy loading, cache homepage with revalidation

## 8. Security

- Protect every `/admin` route and every admin API route on the server (check session + role)
- Hash passwords with bcrypt; never return passwordHash from any API
- Sanitize all saved HTML; validate all API input (e.g. with Zod)
- Rate-limit login and password-reset endpoints
- Signed Cloudinary uploads (don't expose the API secret to the browser)

## 9. Build order (stop after each phase for review)

1. **Setup:** Next.js + TypeScript + Tailwind, folder structure, MongoDB connection, theme colours, `.env.example`, a seed script that creates an admin user and some sample categories/posts
2. **Auth:** login, logout, password reset, route protection
3. **Admin shell:** top bar, side menu, mobile drawer, Screen Options/Help panels
4. **Posts:** list screen (status counts, search, pagination, row actions, bulk actions, quick edit) and Add/Edit Post screen with TipTap + Cloudinary
5. **Categories and Tags** screens
6. **Dashboard**
7. **Public site:** header, homepage, article page, category/tag pages, search, footer, SEO
8. **Media, Users, Pages, Settings, SEO screens**
9. **Polish:** mobile testing of every admin screen, performance, accessibility

## 10. Working rules

- Explain your plan briefly before each phase, then build it
- Keep components small and reusable (`components/admin/*`, `components/site/*`)
- Test every admin screen at phone width (375px) before calling a phase done
- If something in this file is unclear or missing, ask me instead of guessing
- Reference files: brand assets in `/public/brand/`, client screen recordings of the WordPress admin in `/docs/reference/` (watch for layout and behaviour details)