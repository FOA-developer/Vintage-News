import { siteConfig } from "@/lib/site";

const tz = siteConfig.timeZone;

/** "2026/12/08 at 3:04 pm" (WordPress list style), in site time. */
export function formatListDate(iso: string | Date): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(d)
    .replaceAll("-", "/");
  return `${date} at ${formatTime(d)}`;
}

/** "3:04 pm" in site time. */
export function formatTime(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .replace(/\s?([ap])\.?m\.?/i, " $1m")
    .toLowerCase();
}

/** "Dec 8, 2026 at 3:04 pm" in site time. */
export function formatLongDate(iso: string | Date): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
  return `${date} at ${formatTime(d)}`;
}

/** "December 2026" for a "2026-12" key. */
export function formatMonthKey(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(y, m - 1, 1),
  );
}

const offsetMs = siteConfig.utcOffsetMinutes * 60 * 1000;

/** ISO → value for <input type="datetime-local"> in site time ("2026-12-08T15:04"). */
export function toSiteInput(iso: string | Date | null | undefined): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + offsetMs).toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value in site time → ISO string (or null if empty/invalid). */
export function fromSiteInput(value: string): string | null {
  if (!value) return null;
  const t = Date.parse(`${value.length === 16 ? `${value}:00` : value}Z`);
  return Number.isNaN(t) ? null : new Date(t - offsetMs).toISOString();
}

/** Start/end of a "YYYY-MM" month in site time, as Dates (for queries). */
export function monthRange(key: string): { start: Date; end: Date } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return null;
  return { start: new Date(Date.UTC(y, mo - 1, 1) - offsetMs), end: new Date(Date.UTC(y, mo, 1) - offsetMs) };
}

/** "Today, 3:04 pm" / "Yesterday, …" / "Tomorrow, …" / "Dec 6, 3:04 pm" (WordPress Activity style). */
export function formatActivityDate(iso: string | Date, now: Date | number = Date.now()): string {
  const day = (d: Date | number) => Math.floor((new Date(d).getTime() + offsetMs) / 86_400_000);
  const diff = day(new Date(iso)) - day(now);
  const prefix =
    diff === 0
      ? "Today"
      : diff === -1
        ? "Yesterday"
        : diff === 1
          ? "Tomorrow"
          : new Intl.DateTimeFormat("en-US", {
              timeZone: tz,
              month: "short",
              day: "numeric",
              ...(Math.abs(diff) > 300 ? { year: "numeric" } : {}),
            }).format(new Date(iso));
  return `${prefix}, ${formatTime(iso)}`;
}

/** "Tuesday, December 8, 2026" (today's date in the site header). */
export function formatFullDate(iso: string | Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date(iso));
}

/** "December 8, 2026" in site time. */
export function formatDate(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "long", day: "numeric", year: "numeric" }).format(new Date(iso));
}

/** "just now" / "5 minutes ago" / "2 hours ago" / "3 days ago" / "December 8, 2026" (after a week). */
export function formatRelative(iso: string | Date, now: Date | number = Date.now()): string {
  const s = Math.round((new Date(now).getTime() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"} ago`;
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86_400) return unit(Math.floor(s / 3600), "hour");
  if (s < 7 * 86_400) return unit(Math.floor(s / 86_400), "day");
  return formatDate(iso);
}
