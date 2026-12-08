"use client";

import { useActionState } from "react";
import { Loader2, Mail } from "lucide-react";
import { subscribe, type SubscribeState } from "@/lib/public/actions";

/** Newsletter sign-up block. `variant="footer"` is the compact dark version. */
export function Newsletter({ variant = "block" }: { variant?: "block" | "footer" }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, { status: "idle", message: "" });
  const dark = variant === "footer";
  const id = `newsletter-email-${variant}`;

  return (
    <section
      id={dark ? "newsletter" : undefined}
      aria-labelledby={`${id}-title`}
      className={dark ? "" : "rounded-sm border border-brand-gold/40 bg-brand-cream/60 px-5 py-7 sm:px-8"}
    >
      <div className={dark ? "" : "mx-auto max-w-2xl text-center"}>
        {!dark && (
          <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-brand-green text-white">
            <Mail className="size-6" aria-hidden="true" />
          </span>
        )}
        <h2
          id={`${id}-title`}
          className={
            dark
              ? "text-[13px] font-bold tracking-[0.12em] uppercase"
              : "font-headline text-2xl font-bold text-ink sm:text-[28px]"
          }
        >
          {dark ? "Newsletter" : "Get the day’s top stories in your inbox"}
        </h2>
        <p className={dark ? "mt-2 text-[14px] text-white/75" : "mt-2 text-[15px] text-zinc-700"}>
          {dark
            ? "The headlines, every morning."
            : "Credible news as it happens: a short morning briefing, free. Unsubscribe anytime."}
        </p>

        {state.status === "success" ? (
          <p
            role="status"
            className={`mt-4 rounded-md px-4 py-3 text-[15px] font-semibold ${dark ? "bg-white/10 text-white" : "bg-brand-green text-white"}`}
          >
            {state.message}
          </p>
        ) : (
          <form
            action={action}
            className={`mt-4 flex flex-col gap-2 sm:flex-row ${dark ? "" : "sm:mx-auto sm:max-w-lg"}`}
          >
            <label htmlFor={id} className="sr-only">
              Email address
            </label>
            <input
              id={id}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="Your email address"
              className={`h-12 w-full min-w-0 shrink-0 rounded-md sm:w-auto sm:flex-1 border px-4 text-base outline-none focus:ring-2 ${
                dark
                  ? "border-white/20 bg-white/10 text-white placeholder:text-white/50 focus:ring-brand-gold"
                  : "border-zinc-300 bg-white focus:border-brand-green focus:ring-brand-green/20"
              }`}
            />
            {/* Honeypot for bots */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <button
              type="submit"
              disabled={pending}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-[15px] font-bold transition ${
                dark
                  ? "bg-brand-gold text-ink hover:bg-[#d7b15c]"
                  : "bg-brand-green text-white hover:bg-brand-green-bright"
              }`}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              Subscribe
            </button>
          </form>
        )}
        {state.status === "error" && (
          <p role="alert" className={`mt-2 text-[14px] ${dark ? "text-red-200" : "text-red-700"}`}>
            {state.message}
          </p>
        )}
      </div>
    </section>
  );
}
