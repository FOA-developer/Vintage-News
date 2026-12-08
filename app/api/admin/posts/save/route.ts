import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/session";
import { savePostAs } from "@/lib/posts/save";

/** Save / publish / autosave from the post editor. */
export async function POST(request: Request) {
  // Same-origin only (server actions check this automatically; route handlers don't).
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ ok: false, error: "Not allowed" }, { status: 403 });
  }
  const auth = await requireApiUser("edit_posts");
  if (!auth.ok) return auth.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  try {
    return NextResponse.json(await savePostAs(auth.user, body));
  } catch (err) {
    console.error("[posts/save]", err);
    return NextResponse.json(
      { ok: false, error: "Could not reach the database. Your changes are kept on this device; try again shortly." },
      { status: 500 },
    );
  }
}
