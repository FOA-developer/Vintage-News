import { config } from "dotenv"; config({ path: ".env.local", quiet: true });
import mongoose from "mongoose";
async function main() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const db = mongoose.connection.db!;
  const s = await db.collection("settings").findOne({ _id: "site" as never });
  const posts = db.collection("posts");
  console.log(JSON.stringify({
    discourageSearch: s?.seo?.discourageSearch ?? null,
    googleVerif: !!s?.seo?.googleVerification, shareImage: !!s?.seo?.shareImage?.url,
    published: await posts.countDocuments({ status: "publish" }),
    demo: await posts.countDocuments({ "featuredImage.publicId": /^vnn\/demo\// }),
    sample: await posts.countDocuments({ content: /sample content created by the seed script/ }),
    users: await db.collection("users").countDocuments(),
  }));
  await mongoose.disconnect();
}
main();
