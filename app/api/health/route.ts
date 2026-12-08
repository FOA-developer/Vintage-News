import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/health: confirms the app can reach MongoDB. Returns no data. */
export async function GET() {
  try {
    await dbConnect();
    await mongoose.connection.db?.admin().ping();
    return NextResponse.json({ ok: true, db: "connected" });
  } catch {
    return NextResponse.json({ ok: false, db: "unreachable" }, { status: 503 });
  }
}
