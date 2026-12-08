/**
 * Seed the database with an admin user, the default categories, some tags and sample posts.
 * Run:  npm run seed
 * Safe to run more than once: existing records (matched by email/slug) are left alone.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { connectMongo } from "../lib/mongoose";
import { slugify } from "../lib/slugify";
import { Category, Post, Tag, User } from "../models";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`✖ ${name} is not set. Add it to .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

// Main nav sections first, then the ones that go under "More".
const CATEGORIES = [
  ["National", "News from across Nigeria's 36 states and the FCT."],
  ["Politics", "Government, elections, parties and policy."],
  ["Business", "Economy, markets, banking, oil and gas, and enterprise."],
  ["Opinion", "Editorials and opinion pieces."],
  ["Entertainment", "Nollywood, music, celebrities and lifestyle."],
  ["Sports", "Football, athletics and sport at home and abroad."],
  ["Columns", "Regular columns from our writers."],
  ["Metro", "City news, crime and community stories."],
  ["World", "International news and Africa."],
  ["Health", "Health, medicine and wellbeing."],
  ["Technology", "Tech, telecoms and startups."],
  ["Education", "Schools, universities and exams."],
] as const;

const TAGS = ["Lagos", "Abuja", "Economy", "Super Eagles", "Nollywood", "Elections", "Naira", "Youth"];

// Sample posts: [title, category, tags, isFeatured, isBreaking]
const POSTS: [string, string, string[], boolean, boolean][] = [
  ["Federal Government unveils new plan for rural road repairs", "National", ["Economy"], true, false],
  ["Lagos commuters welcome extended rail service hours", "Metro", ["Lagos"], false, true],
  ["Senate begins debate on electoral reform bill", "Politics", ["Elections", "Abuja"], true, false],
  ["Naira steadies as central bank announces new measures", "Business", ["Naira", "Economy"], false, false],
  ["Small businesses in Kano report rise in online sales", "Business", ["Economy"], false, false],
  ["Super Eagles name squad for upcoming qualifiers", "Sports", ["Super Eagles"], true, false],
  ["Local league club opens youth academy in Enugu", "Sports", ["Youth"], false, false],
  ["Nollywood film premieres to full house in Abuja", "Entertainment", ["Nollywood", "Abuja"], false, false],
  ["Afrobeats stars announce December homecoming concert", "Entertainment", ["Lagos"], false, false],
  ["Why young Nigerians must take part in local elections", "Opinion", ["Elections", "Youth"], false, false],
  ["Hospitals in the South-West receive new medical equipment", "Health", [], false, false],
  ["Tech hub in Yaba launches free coding programme", "Technology", ["Lagos", "Youth"], false, false],
  ["Universities resume after semester break", "Education", ["Youth"], false, false],
  ["West African leaders meet on regional trade", "World", ["Economy"], false, false],
  ["Notes from the newsroom: covering a busy week", "Columns", [], false, false],
];

function sampleContent(title: string): string {
  return [
    `<p><strong>${title}.</strong> This is sample content created by the seed script so the site and admin have something to show during development.</p>`,
    `<h2>What happened</h2>`,
    `<p>Replace this text with a real story. Paragraphs, headings, lists, quotes and images will all be supported by the editor.</p>`,
    `<blockquote><p>“A sample quote from a source would appear here.”</p></blockquote>`,
    `<ul><li>First key point of the story</li><li>Second key point of the story</li></ul>`,
    `<p>The final paragraph wraps up the story with what to expect next.</p>`,
  ].join("\n");
}

async function main() {
  const uri = required("MONGODB_URI");
  const adminEmail = required("SEED_ADMIN_EMAIL").toLowerCase().trim();
  const adminPassword = required("SEED_ADMIN_PASSWORD");
  const adminName = process.env.SEED_ADMIN_NAME || "Site Administrator";

  if (adminPassword.length < 8) {
    console.error("✖ SEED_ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  await connectMongo(uri);
  console.log("✔ Connected to MongoDB");

  // Make sure all indexes declared in the schemas exist.
  await Promise.all([User.syncIndexes(), Category.syncIndexes(), Tag.syncIndexes(), Post.syncIndexes()]);
  console.log("✔ Indexes in sync");

  // --- Admin user ---
  let admin = await User.findOne({ email: adminEmail });
  if (admin) {
    console.log(`• Admin ${adminEmail} already exists (password not changed)`);
  } else {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "administrator",
    });
    console.log(`✔ Created administrator ${adminEmail}`);
  }

  // --- Categories ---
  const categoryIds = new Map<string, Types.ObjectId>();
  for (const [name, description] of CATEGORIES) {
    const slug = slugify(name);
    const cat = await Category.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name, slug, description, parent: null } },
      { upsert: true, returnDocument: "after" },
    );
    categoryIds.set(name, cat._id);
  }
  console.log(`✔ ${CATEGORIES.length} categories ready`);

  // --- Tags ---
  const tagIds = new Map<string, Types.ObjectId>();
  for (const name of TAGS) {
    const slug = slugify(name);
    const tag = await Tag.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name, slug, description: "" } },
      { upsert: true, returnDocument: "after" },
    );
    tagIds.set(name, tag._id);
  }
  console.log(`✔ ${TAGS.length} tags ready`);

  // --- Posts (spread over the last few days so "2 hours ago" etc. look realistic) ---
  let created = 0;
  const now = Date.now();
  for (const [i, [title, category, tags, isFeatured, isBreaking]] of POSTS.entries()) {
    const slug = slugify(title);
    if (await Post.exists({ slug })) continue;
    const publishedAt = new Date(now - i * 3 * 60 * 60 * 1000); // every 3 hours
    const post = await Post.create({
      title,
      slug,
      content: sampleContent(title),
      excerpt: `Sample excerpt for “${title}”. A one or two sentence summary shown on listing pages.`,
      status: "publish",
      author: admin._id,
      categories: [categoryIds.get(category)!],
      tags: tags.map((t) => tagIds.get(t)!),
      publishedAt,
      isFeatured,
      isBreaking,
      seo: { metaTitle: "", metaDescription: "" },
    });
    // Date the sample as if it was written when it was published, so admin lists read newest-first.
    // (raw driver update: Mongoose treats createdAt as immutable)
    await Post.collection.updateOne({ _id: post._id }, { $set: { createdAt: publishedAt, updatedAt: publishedAt } });
    created++;
  }

  // A couple of non-published posts so the admin status counts have something to show.
  const extras = [
    { title: "Draft: Budget analysis (work in progress)", status: "draft" },
    { title: "Pending review: Interview with a state governor", status: "pending" },
  ] as const;
  for (const { title, status } of extras) {
    const slug = slugify(title);
    if (await Post.exists({ slug })) continue;
    await Post.create({
      title,
      slug,
      content: sampleContent(title),
      status,
      author: admin._id,
      categories: [categoryIds.get("National")!],
    });
    created++;
  }
  console.log(`✔ ${created} sample posts created (${POSTS.length + extras.length - created} already existed)`);
}

main()
  .catch((err) => {
    console.error("✖ Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
