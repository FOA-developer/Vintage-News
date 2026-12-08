import "server-only";
import { env } from "@/lib/env";
import { connectMongo } from "@/lib/mongoose";

/** Call at the top of any server code that touches the database. */
export function dbConnect() {
  return connectMongo(env().MONGODB_URI);
}
