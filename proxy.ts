import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

/**
 * First line of defence for /admin and /api/admin: a fast signature check on the session cookie.
 * The authoritative check (user still exists, role, session not revoked) runs on the server in
 * requireUser() / requireApiUser(), so this is never the only protection.
 */
const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/lost-password", "/admin/reset-password"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/admin");
  const isPublic = PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  let response: NextResponse;
  if (isPublic) {
    response = NextResponse.next();
  } else {
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (session) {
      response = NextResponse.next();
    } else if (isApi) {
      response = NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    } else {
      const login = new URL("/admin/login", request.url);
      if (pathname !== "/admin") login.searchParams.set("redirect_to", pathname + search);
      response = NextResponse.redirect(login);
    }
  }

  // Admin pages must never be cached or indexed.
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
