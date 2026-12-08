import { siteConfig } from "@/lib/site";
import { TelegramIcon, WhatsappIcon } from "./SocialIcons";

/** "Stay connected" banner: WhatsApp channel and Telegram. Hidden until at least one link is set in lib/site.ts. */
export function StayConnected() {
  const whatsapp: string = siteConfig.social.whatsappChannel;
  const telegram: string = siteConfig.social.telegram;
  if (!whatsapp && !telegram) return null;
  return (
    <section aria-labelledby="stay-connected" className="overflow-hidden rounded-sm bg-brand-green text-white">
      <div className="flex flex-col items-start gap-5 bg-[radial-gradient(circle_at_100%_0%,rgba(201,160,74,0.35),transparent_45%)] px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h2 id="stay-connected" className="font-headline text-[22px] font-bold sm:text-2xl">
            Stay connected
          </h2>
          <p className="mt-1 text-[15px] text-white/85">Get breaking news on your phone the moment it happens.</p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 text-[15px] font-bold text-[#0b3b1c] transition hover:brightness-105"
            >
              <WhatsappIcon className="size-5" />
              Join our WhatsApp Channel
            </a>
          )}
          {telegram && (
            <a
              href={telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#229ED9] px-5 text-[15px] font-bold text-white transition hover:brightness-105"
            >
              <TelegramIcon className="size-5" />
              Follow on Telegram
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
