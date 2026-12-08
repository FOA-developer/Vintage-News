import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { siteConfig } from "@/lib/site";

/**
 * Login / password screens. Phone: single clean column. Desktop: green brand panel + form.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-white font-sans text-[15px] text-ink lg:grid lg:grid-cols-2">
      {/* Brand panel (desktop only) */}
      <aside className="relative hidden overflow-hidden bg-brand-green text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.12),transparent_45%),radial-gradient(circle_at_85%_90%,rgba(201,160,74,0.25),transparent_50%)]"
        />
        <Link
          href="/"
          className="relative flex items-center gap-3 self-start rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <BrandLogo size={56} priority />
          <span className="font-headline text-xl font-semibold">{siteConfig.name}</span>
        </Link>
        <div className="relative max-w-md">
          <div className="mb-6 h-px w-16 bg-brand-gold" />
          <p className="font-headline text-4xl leading-tight font-semibold xl:text-5xl">{siteConfig.tagline}</p>
          <p className="mt-4 text-base text-white/75">
            Write, edit and publish stories from anywhere, right from your phone.
          </p>
        </div>
        <p className="relative text-sm text-white/60">
          © {new Date().getFullYear()} {siteConfig.name}
        </p>
      </aside>

      {/* Form column */}
      <div className="flex min-h-dvh flex-col px-5 pt-10 pb-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center">
          <Link
            href="/"
            className="mb-8 flex items-center gap-3 self-start rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-green lg:hidden"
          >
            <BrandLogo size={52} priority />
            <span className="font-headline text-lg leading-tight font-semibold">{siteConfig.name}</span>
          </Link>
          {children}
        </div>
        <p className="mx-auto mt-10 w-full max-w-[400px] text-sm">
          <Link href="/" className="text-muted transition hover:text-ink">
            &larr; Back to {siteConfig.name}
          </Link>
        </p>
      </div>
    </main>
  );
}
