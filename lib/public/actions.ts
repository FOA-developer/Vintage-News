"use server";

import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { Subscriber } from "@/models";

export type SubscribeState = { status: "idle" | "success" | "error"; message: string };

/** Newsletter sign-up (stores the address; sending newsletters is set up later). */
export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  // Bots fill every field; people never see this one.
  if (String(formData.get("company") ?? "")) return { status: "success", message: "Thanks! You're on the list." };
  const parsed = z
    .email()
    .max(254)
    .safeParse(
      String(formData.get("email") ?? "")
        .trim()
        .toLowerCase(),
    );
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };
  try {
    await dbConnect();
    const limit = await rateLimit(`subscribe:${await getClientIp()}`, 5, 3600);
    if (!limit.ok)
      return { status: "error", message: "Too many sign-ups from this connection. Please try again later." };
    await Subscriber.updateOne({ email: parsed.data }, { $setOnInsert: { email: parsed.data } }, { upsert: true });
    return { status: "success", message: "Thanks! You're on the list." };
  } catch {
    return { status: "error", message: "Sorry, we couldn't sign you up just now. Please try again." };
  }
}
