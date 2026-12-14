import { siteConfig } from "@/lib/site";

type IconProps = { className?: string };
const svg = (className = "size-4") => ({
  className,
  viewBox: "0 0 24 24",
  "aria-hidden": true as const,
  focusable: "false" as const,
});

export const FacebookIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M14 8h3V4h-3c-2.76 0-5 2.24-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.55.45-1 1-1z" />
  </svg>
);
export const XIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M18.2 2.5h3.3l-7.2 8.3 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.2 2.5h6.8l4.7 6.2 5.5-6.2zm-1.2 17.5h1.8L7.1 4.4H5.1L17 20z" />
  </svg>
);
export const InstagramIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
export const YoutubeIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1-5.8 3.1z" />
  </svg>
);
export const WhatsappIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" />
  </svg>
);
export const LinkedinIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11.75H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v6.11h-4v-5.42c0-1.29-.02-2.95-1.8-2.95-1.8 0-2.07 1.4-2.07 2.86v5.51h-4z" />
  </svg>
);
export const TelegramIcon = ({ className }: IconProps) => (
  <svg {...svg(className)} fill="currentColor">
    <path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.1l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z" />
  </svg>
);

export type SocialSettings = { facebook: string; x: string; instagram: string; youtube: string };

/** Accounts with a link (Settings → Social media); empty ones are hidden. */
export function socialLinks(social: SocialSettings) {
  return [
    { name: "Facebook", href: social.facebook, Icon: FacebookIcon },
    { name: "X (Twitter)", href: social.x, Icon: XIcon },
    { name: "Instagram", href: social.instagram, Icon: InstagramIcon },
    { name: "YouTube", href: social.youtube, Icon: YoutubeIcon },
  ].filter((l) => l.href);
}

export const hasSocialLinks = (social: SocialSettings) => socialLinks(social).length > 0;

export function SocialLinks({
  social,
  className = "",
  itemClassName = "",
}: {
  social: SocialSettings;
  className?: string;
  itemClassName?: string;
}) {
  const links = socialLinks(social);
  if (!links.length) return null;
  return (
    <ul className={`flex items-center ${className}`}>
      {links.map(({ name, href, Icon }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${siteConfig.name} on ${name}`}
            className={itemClassName}
          >
            <Icon />
          </a>
        </li>
      ))}
    </ul>
  );
}
