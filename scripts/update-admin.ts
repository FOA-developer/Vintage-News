/**
 * Change the existing administrator's name and email to the SEED_ADMIN_NAME / SEED_ADMIN_EMAIL
 * values in .env.local. The password is NOT changed, and all their posts stay theirs.
 *
 * Run:  npm run admin:update
 * If there is more than one administrator, say which one to change:
 *       npm run admin:update -- --from old@example.com
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import mongoose from "mongoose";
import { connectMongo } from "../lib/mongoose";
import { User } from "../models";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`✖ ${name} is not set. Add it to .env.local.`);
    process.exit(1);
  }
  return value;
}

async function main() {
  const uri = required("MONGODB_URI");
  const newEmail = required("SEED_ADMIN_EMAIL").toLowerCase();
  const newName = required("SEED_ADMIN_NAME");
  const fromIdx = process.argv.indexOf("--from");
  const fromEmail = fromIdx > -1 ? process.argv[fromIdx + 1]?.toLowerCase().trim() : undefined;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    console.error("✖ SEED_ADMIN_EMAIL doesn't look like an email address.");
    process.exit(1);
  }

  await connectMongo(uri);

  // Already using the new email? Just make sure the name matches.
  const existing = await User.findOne({ email: newEmail });
  if (existing) {
    if (fromEmail && existing.email !== fromEmail) {
      console.error(`✖ Another account already uses ${newEmail}. Pick a different email.`);
      process.exit(1);
    }
    existing.name = newName;
    await existing.save();
    console.log(`✔ ${newEmail} already exists — name set to "${newName}". Password unchanged.`);
    return;
  }

  let target;
  if (fromEmail) {
    target = await User.findOne({ email: fromEmail, role: "administrator" });
    if (!target) {
      console.error(`✖ No administrator with the email ${fromEmail}.`);
      process.exit(1);
    }
  } else {
    const admins = await User.find({ role: "administrator" }).select("email name").lean();
    if (admins.length !== 1) {
      console.error(`✖ Found ${admins.length} administrators. Say which one to change:`);
      for (const a of admins) console.error(`   npm run admin:update -- --from ${a.email}   (${a.name})`);
      process.exit(1);
    }
    target = await User.findById(admins[0]._id);
  }

  const oldEmail = target!.email;
  target!.email = newEmail;
  target!.name = newName;
  await target!.save();
  console.log(`✔ Administrator updated: ${oldEmail} → ${newEmail}, name "${newName}". Password unchanged.`);
}

main()
  .catch((err) => {
    console.error("✖ Update failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
