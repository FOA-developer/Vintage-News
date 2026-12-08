import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";

export default function SiteNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-headline text-7xl font-bold text-brand-green">404</p>
      <h1 className="mt-2 font-headline text-3xl font-bold">We couldn’t find that page</h1>
      <p className="mt-3 text-[16px] text-zinc-600">
        The story may have moved or been taken down. Try searching for it:
      </p>
      <Form action="/search" role="search" className="mx-auto mt-6 flex max-w-md gap-2">
        <label htmlFor="nf-search" className="sr-only">
          Search news
        </label>
        <input
          id="nf-search"
          type="search"
          name="q"
          placeholder="Search news…"
          className="h-12 min-w-0 flex-1 rounded-md border border-zinc-300 px-4 text-base outline-none focus:border-brand-green"
        />
        <button
          type="submit"
          aria-label="Search"
          className="inline-flex size-12 items-center justify-center rounded-md bg-brand-green text-white"
        >
          <Search className="size-5" />
        </button>
      </Form>
      <Link href="/" className="mt-6 inline-block font-semibold text-brand-green hover:underline">
        ← Back to the homepage
      </Link>
    </div>
  );
}
