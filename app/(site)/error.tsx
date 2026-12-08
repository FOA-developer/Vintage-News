"use client";

/** Shown if the public site can't load (e.g. the database is unreachable). */
export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-headline text-3xl font-bold">We’ll be right back</h1>
      <p className="mt-3 text-[16px] text-zinc-600">
        The news is taking longer than usual to load. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-12 items-center rounded-md bg-brand-green px-6 font-bold text-white hover:bg-brand-green-bright"
      >
        Try again
      </button>
    </div>
  );
}
