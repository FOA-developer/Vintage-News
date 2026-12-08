import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** GET /api/admin/me: the logged-in user (example of a protected admin API route). */
export async function GET() {
  const auth = await requireApiUser();
  if (!auth.ok) return auth.response;
  return NextResponse.json({ user: auth.user });
}
