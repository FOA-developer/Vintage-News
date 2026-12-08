# Vintage Nigerian News

News website + custom WordPress-style CMS. Next.js (App Router, TypeScript), MongoDB/Mongoose, Tailwind, Cloudinary.

## Getting started

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in at least `MONGODB_URI`, `AUTH_SECRET` and the `SEED_ADMIN_*` values.
3. `npm run seed` creates the admin user, categories, tags and sample posts (safe to re-run).
4. `npm run dev` and open http://localhost:3000. Visit `/api/health` to check the database connection, and `/admin` to log in.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run seed` | Seed the database |

## Structure

```
app/(site)/        public website
app/admin/         admin (CMS)
app/api/           API routes
components/site/   public-site components
components/admin/  admin components
lib/               db connection, env, helpers, site config
models/            Mongoose models
scripts/           seed and maintenance scripts
public/brand/      logo and brand assets
docs/reference/    client screen recordings of WordPress admin
```

Brand colours and fonts are defined once, as CSS variables, at the top of `app/globals.css`.

## Authentication

- Login: `/admin/login`. Lost password: `/admin/lost-password`. Reset: `/admin/reset-password?token=…` (link valid 1 hour, single use).
- Sessions are a signed JWT in an HTTP-only cookie (`vnn_session`). "Remember Me" keeps you logged in for 14 days; otherwise until the browser closes (max 2 days).
- Resetting a password logs that user out on every device.
- Without `SMTP_HOST`, password-reset emails are printed to the dev server console (development only).
- Protecting new admin code:
  - Pages and server actions: `const user = await requireUser("edit_posts")` (from `lib/auth/session.ts`)
  - API routes: `const auth = await requireApiUser("edit_posts"); if (!auth.ok) return auth.response;`
  - Capabilities per role are in `lib/auth/roles.ts`.
