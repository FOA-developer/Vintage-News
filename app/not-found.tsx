import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { siteConfig } from "@/lib/site";

/** Fallback 404 for addresses outside the public site's pages. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <BrandLogo size={88} alt={siteConfig.name} />
      <p className="font-headline text-6xl font-bold text-brand-green">404</p>
      <h1 className="font-headline text-2xl font-bold">Page not found</h1>
      <Link href="/" className="font-semibold text-brand-green hover:underline">
        ← Go to {siteConfig.name}
      </Link>
    </div>
  );
}
