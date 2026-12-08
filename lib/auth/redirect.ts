/** Only allow redirects to admin paths on this site (prevents open-redirects via ?redirect_to=). */
export function safeAdminRedirect(target: unknown, fallback = "/admin"): string {
  if (typeof target !== "string") return fallback;
  if (!target.startsWith("/admin") || target.startsWith("//") || target.includes("\\")) return fallback;
  if (/^\/admin\/(login|lost-password|reset-password)/.test(target)) return fallback;
  return target;
}
