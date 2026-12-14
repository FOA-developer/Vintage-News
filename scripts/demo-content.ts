/**
 * Demo stories, so the site can be shown with real-looking content before launch.
 *
 *   npm run demo:add      add 10 demo stories with photos (uploaded to Cloudinary)
 *   npm run demo:remove   delete them all again: posts, Media Library items and the Cloudinary images
 *
 * The stories are original sample text written for this site: the people in them are invented.
 * The photos are openly licensed from Wikimedia Commons; each caption credits the photographer
 * and licence, as the licences require. Remove the demo content before the site goes live.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import { connectMongo } from "../lib/mongoose";
import { Category, Media, Post, User } from "../models";

const DEMO_FOLDER = "vnn/demo";
const UA = { "user-agent": "VNN-demo-content/1.0 (setup script)" };
const API = process.env.CLOUDINARY_API_URL || "https://api.cloudinary.com";

type Demo = {
  slug: string;
  title: string;
  category: string; // category name
  file: string; // Wikimedia Commons file title
  caption: string; // what the photo shows; the credit is added automatically
  excerpt: string;
  body: string[]; // paragraphs; a string starting with "## " becomes a sub-heading, "> " a quote
  hoursAgo: number;
  featured?: boolean;
  breaking?: boolean;
};

const STORIES: Demo[] = [
  {
    slug: "lagos-unveils-plan-to-ease-traffic-on-busiest-corridors",
    title: "Lagos unveils plan to ease traffic on its busiest corridors",
    category: "National",
    file: "File:Traffic stop in Maryland, Kosofe, Lagos-Nigeria.jpg",
    caption: "Vehicles at a traffic stop in Maryland, Lagos",
    excerpt:
      "New bus lanes, timed traffic lights and more officers at choke points are part of a plan the state says will cut travel times within a year.",
    body: [
      "The Lagos State Government on Monday unveiled a plan to ease congestion on some of the city's busiest roads, promising new dedicated bus lanes, smarter traffic lights and more traffic officers at known choke points.",
      "Officials said the first phase would focus on the Ikorodu Road, Maryland and Oshodi corridors, where commuters routinely spend more than two hours on journeys of under 20 kilometres.",
      "## What changes first",
      "Under the plan, traffic lights at 40 major junctions will be linked so that they respond to the flow of vehicles instead of running on fixed timers. Additional officers will be posted to the junctions during the morning and evening rush.",
      "> We want a worker in Ikorodu to get to the Island and back home in time to see their children awake.",
      'Transport analyst Adaeze Nwosu welcomed the plan but said enforcement would decide its success. "Lagos has had good plans before. The difference will be whether bus lanes stay clear of private cars," she said.',
      "The state said residents would be consulted on the bus-lane routes before work begins early next year.",
    ],
    hoursAgo: 1,
    featured: true,
  },
  {
    slug: "senate-committee-opens-public-hearings-on-electoral-amendment-bill",
    title: "Senate committee opens public hearings on electoral amendment bill",
    category: "Politics",
    file: "File:National Assembly Building with Mace, Abuja, Nigeria.jpg",
    caption: "The National Assembly building in Abuja",
    excerpt:
      "Civil society groups, party officials and election observers are expected to present memoranda over three days of hearings in Abuja.",
    body: [
      "A Senate committee on Tuesday opened three days of public hearings on a bill to amend the Electoral Act, with civil society groups, political parties and election observers lining up to make submissions.",
      "The proposed changes cover the electronic transmission of results, timelines for party primaries and new rules on campaign spending.",
      "## Calls for clarity",
      'Several groups urged lawmakers to write clear deadlines into the law. "Voters deserve to know exactly when and how results will be published," said Ibrahim Danladi of a coalition of election monitoring groups.',
      "Party representatives were divided on the spending limits, with some arguing they were too low for national campaigns and others saying they did not go far enough.",
      "The committee chairman said a report would be sent to the full Senate before the end of the legislative year.",
    ],
    hoursAgo: 3,
    breaking: true,
  },
  {
    slug: "traders-at-balogun-market-report-busy-season-ahead-of-the-holidays",
    title: "Traders at Balogun Market report busy season ahead of the holidays",
    category: "Business",
    file: "File:Balogun Market, Lagos Island.jpg",
    caption: "Shoppers and traders at Balogun Market, Lagos Island",
    excerpt:
      "Fabric and clothing sellers say footfall is up, but higher transport and import costs are squeezing their profits.",
    body: [
      "Traders at Balogun Market on Lagos Island say the run-up to the holidays has brought crowds back to the busy shopping district, even as rising costs eat into their margins.",
      "Fabric sellers reported strong demand for ankara and lace ahead of weddings and end-of-year celebrations.",
      '"The customers are here, but what I pay to bring goods into the market has nearly doubled," said Mrs Folake Adeyemi, who has sold fabrics in the market for 18 years.',
      "## Prices and payments",
      "Many traders said they now accept bank transfers and point-of-sale payments for most sales, a change that has made it easier to serve customers who carry little cash.",
      "Market leaders called on the authorities to improve parking and security around the market during the busy weeks ahead.",
    ],
    hoursAgo: 5,
  },
  {
    slug: "super-eagles-begin-camp-as-coach-names-squad-for-qualifiers",
    title: "Super Eagles begin camp as coach names squad for qualifiers",
    category: "Sports",
    file: "File:Nigeria vs Argentina.jpg",
    caption: "File photo: Nigeria's players celebrate a goal",
    excerpt:
      "A mix of experienced players and new call-ups will report to camp this week ahead of two crucial qualifying matches.",
    body: [
      "Nigeria's national team will open camp this week after the technical crew named a 25-man squad for two qualifying matches later this month.",
      "The list blends experienced players based in Europe with four first-time call-ups from the domestic league, a move the coach said rewards strong form at home.",
      '"Every place in this squad has been earned. The new players bring hunger, and the senior players bring calm," the coach told reporters.',
      "## Fans hopeful",
      "Supporters' groups say they expect a full stadium for the home match. Ticket sales open on Thursday.",
      "The team needs at least four points from the two games to stay in contention for a place at the finals.",
    ],
    hoursAgo: 7,
    featured: true,
  },
  {
    slug: "awka-film-crews-busy-as-nollywood-production-boom-continues",
    title: "Awka film crews busy as Nollywood production boom continues",
    category: "Entertainment",
    file: "File:A film set in Nollywood Awka.jpg",
    caption: "Cast and crew on a Nollywood film set in Awka",
    excerpt:
      "Producers say the Anambra capital has become a favourite location, bringing work for actors, crews, caterers and hotels.",
    body: [
      "Film crews have become a familiar sight on the streets of Awka, as more Nollywood productions choose the Anambra State capital as a location.",
      "Producers say lower costs, welcoming communities and a growing pool of trained crew members make the city attractive for shoots.",
      '"We shot most of our last film here in five weeks. Ten years ago, we would have gone to Lagos for everything," said producer Chidi Okonkwo.',
      "## Jobs beyond the camera",
      "Local businesses say the boom has brought steady work for caterers, hotels, transport operators and costume makers.",
      "Industry groups are now calling for more training programmes for sound engineers and editors to meet the demand.",
    ],
    hoursAgo: 9,
  },
  {
    slug: "badagry-farmers-expect-bigger-harvest-after-good-rains",
    title: "Badagry farmers expect bigger harvest after good rains",
    category: "Metro",
    file: "File:Woman farmer harvesting.jpg",
    caption: "A farmer harvests crops at her farm in Badagry, Lagos State",
    excerpt:
      "Vegetable and cassava farmers on the outskirts of Lagos say steady rainfall has improved yields, but they want better roads to markets.",
    body: [
      "Farmers in Badagry, on the western edge of Lagos State, say steady rainfall this season has led to one of their best harvests in years.",
      "Vegetable growers report healthy crops of tomatoes, peppers and leafy greens, while cassava farmers expect higher yields than last year.",
      '"When the rain is good, the land gives back. Our problem now is getting the produce to the market before it spoils," said farmer Mrs Comfort Mensah.',
      "Farmers called for repairs to rural roads and for more cold-storage facilities, which they say would cut waste and help keep food prices down in the city.",
    ],
    hoursAgo: 12,
  },
  {
    slug: "oyo-community-switches-on-solar-mini-grid-powering-homes-and-shops",
    title: "Oyo community switches on solar mini-grid powering homes and shops",
    category: "Technology",
    file: "File:Solar photovoltaic panels in Irawo, Atisbo, Oyo State, Nigeria.jpg",
    caption: "Solar panels installed in Irawo, Atisbo, Oyo State",
    excerpt:
      "Residents of a rural community now have electricity through the day and evening, and businesses say they are saving on fuel.",
    body: [
      "A solar mini-grid serving hundreds of homes and shops has been switched on in a rural community in Oyo State, bringing steady electricity to residents who relied on generators and kerosene lamps.",
      "The project pairs rows of solar panels with battery storage, allowing power to flow into the evening.",
      'Barber and shop owner Tunde Afolabi said he had cut his fuel spending sharply. "I can open at night now, and the noise of the generator is gone," he said.',
      "## Paying for power",
      "Residents buy power with prepaid meters. Operators say the model can be repeated in other communities far from the national grid.",
    ],
    hoursAgo: 15,
  },
  {
    slug: "teaching-hospital-opens-new-wing-to-cut-waiting-times",
    title: "Teaching hospital opens new wing to cut waiting times",
    category: "Health",
    file: "File:University College Hospital Ibadan(First teaching hospital in Nigeria)3.jpg",
    caption: "University College Hospital, Ibadan",
    excerpt:
      "The new outpatient wing adds consulting rooms and a digital booking system that management says will shorten queues.",
    body: [
      "A teaching hospital in Ibadan has opened a new outpatient wing with additional consulting rooms and a digital appointment system aimed at cutting long waiting times.",
      "Patients will be able to book appointments by text message and receive reminders, instead of queuing from early morning to see a doctor.",
      '"Our patients should not have to spend a whole day waiting. This system lets us plan the clinic and respect their time," said a senior consultant, Dr Bisi Ogunleye.',
      "Health workers' groups welcomed the expansion but said more staff would be needed to make full use of the new space.",
    ],
    hoursAgo: 20,
  },
  {
    slug: "universities-expand-digital-skills-training-for-first-year-students",
    title: "Universities expand digital skills training for first-year students",
    category: "Education",
    file: "File:University Students in the class.jpg",
    caption: "First-year students during orientation",
    excerpt:
      "New courses in coding, data and online safety are being added to orientation programmes at several campuses.",
    body: [
      "Several Nigerian universities are adding short courses in coding, data skills and online safety to their programmes for first-year students.",
      "University administrators say the courses aim to prepare graduates for a job market where digital skills are increasingly expected.",
      '"Whether you study law or agriculture, you will need to work with data. We want every student to leave with that confidence," said a dean of students, Professor Ngozi Eze.',
      "Students said they welcomed the training but asked for better internet access and more computers on campus.",
    ],
    hoursAgo: 26,
  },
  {
    slug: "opinion-lagos-bridges-show-what-good-maintenance-can-achieve",
    title: "Opinion: Lagos bridges show what good maintenance can achieve",
    category: "Opinion",
    file: "File:Lekki Ikoyi Link Bridge.jpg",
    caption: "The Lekki-Ikoyi Link Bridge, Lagos",
    excerpt:
      "Building new roads makes headlines. Looking after the ones we already have saves lives and money, writes our columnist.",
    body: [
      "Every new bridge is opened with ribbons and speeches. Few people gather to celebrate a bridge that is repainted, inspected and repaired on time. Yet that quiet work is what keeps a city moving.",
      "Lagos depends on its bridges. When one closes for emergency repairs, the whole city feels it, in longer journeys, lost working hours and higher transport fares.",
      "## Plan for the long term",
      "Governments at every level should set aside money each year for maintenance, publish inspection reports and fix small problems before they become dangerous ones.",
      "Residents have a part to play too, by reporting damage and keeping drainage channels clear.",
      "Good maintenance will never make the front page. It should still be one of the first things we ask of those who govern us.",
    ],
    hoursAgo: 30,
  },
];

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`✖ ${name} is not set in .env.local`);
    process.exit(1);
  }
  return v;
}

function sign(params: Record<string, string | number>, secret: string): string {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(base + secret)
    .digest("hex");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function toHtml(body: string[]): string {
  return body
    .map((p) =>
      p.startsWith("## ")
        ? `<h2>${esc(p.slice(3))}</h2>`
        : p.startsWith("> ")
          ? `<blockquote><p>${esc(p.slice(2))}</p></blockquote>`
          : `<p>${esc(p)}</p>`,
    )
    .join("");
}

/** Photo URL (1600px wide), photographer and licence from Wikimedia Commons. */
async function commonsImage(file: string) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  for (const [k, v] of Object.entries({
    action: "query",
    format: "json",
    titles: file,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1600",
  }))
    u.searchParams.set(k, v);
  const j = await (await fetch(u, { headers: UA })).json();
  const info = (
    Object.values(j.query.pages)[0] as {
      imageinfo?: Array<{ thumburl: string; extmetadata?: Record<string, { value?: string }> }>;
    }
  ).imageinfo?.[0];
  if (!info) throw new Error(`Photo not found on Wikimedia Commons: ${file}`);
  const plain = (s = "") =>
    s
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  return {
    url: info.thumburl,
    artist: plain(info.extmetadata?.Artist?.value) || "Unknown",
    licence: plain(info.extmetadata?.LicenseShortName?.value) || "see Wikimedia Commons",
  };
}

async function add() {
  const cloud = required("CLOUDINARY_CLOUD_NAME");
  const key = required("CLOUDINARY_API_KEY");
  const secret = required("CLOUDINARY_API_SECRET");
  const admin = await User.findOne({ role: "administrator" }).sort({ createdAt: 1 }).lean();
  if (!admin) throw new Error("No administrator found. Run `npm run seed` first.");
  const cats = new Map((await Category.find().select("name").lean()).map((c) => [c.name, c._id as Types.ObjectId]));

  let added = 0;
  for (const s of STORIES) {
    if (await Post.exists({ slug: s.slug })) {
      console.log(`• already there: ${s.title}`);
      continue;
    }
    const cat = cats.get(s.category);
    if (!cat) throw new Error(`Category "${s.category}" not found. Run \`npm run seed\` first.`);

    const photo = await commonsImage(s.file);
    const bytes = Buffer.from(await (await fetch(photo.url, { headers: UA })).arrayBuffer());
    const publicId = `${DEMO_FOLDER}/${s.slug}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const form = new FormData();
    form.set("file", `data:image/jpeg;base64,${bytes.toString("base64")}`);
    form.set("public_id", publicId);
    form.set("overwrite", "true");
    form.set("timestamp", String(timestamp));
    form.set("api_key", key);
    form.set("signature", sign({ overwrite: "true", public_id: publicId, timestamp }, secret));
    const res = await fetch(`${API}/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
    const up = await res.json();
    if (!res.ok) throw new Error(`Cloudinary upload failed for "${s.title}": ${up.error?.message ?? res.status}`);

    const alt = `${s.caption}. Photo: ${photo.artist} (${photo.licence}), via Wikimedia Commons`;
    await Media.updateOne(
      { publicId: up.public_id },
      {
        $set: { url: up.secure_url, alt, width: up.width, height: up.height, uploadedBy: admin._id },
      },
      { upsert: true },
    );
    await Post.create({
      title: s.title,
      slug: s.slug,
      content: toHtml(s.body),
      excerpt: s.excerpt,
      featuredImage: { url: up.secure_url, publicId: up.public_id, alt },
      status: "publish",
      visibility: "public",
      author: admin._id,
      categories: [cat],
      tags: [],
      publishedAt: new Date(Date.now() - s.hoursAgo * 3600_000),
      seo: { metaTitle: "", metaDescription: s.excerpt },
      isFeatured: !!s.featured,
      isBreaking: !!s.breaking,
    });
    added++;
    console.log(`✔ ${s.title}`);
  }
  console.log(`\n${added} demo stories added. The site shows them within a minute (or restart the server).`);
}

async function remove() {
  const cloud = required("CLOUDINARY_CLOUD_NAME");
  const key = required("CLOUDINARY_API_KEY");
  const secret = required("CLOUDINARY_API_SECRET");
  const prefix = new RegExp(`^${DEMO_FOLDER}/`);
  const media = await Media.find({ publicId: prefix }).select("publicId").lean();
  for (const m of media) {
    const timestamp = Math.floor(Date.now() / 1000);
    const form = new FormData();
    form.set("public_id", m.publicId);
    form.set("timestamp", String(timestamp));
    form.set("api_key", key);
    form.set("signature", sign({ public_id: m.publicId, timestamp }, secret));
    const r = await fetch(`${API}/v1_1/${cloud}/image/destroy`, { method: "POST", body: form });
    console.log(`${r.ok ? "✔" : "✖"} image ${m.publicId}`);
  }
  const posts = await Post.deleteMany({ "featuredImage.publicId": prefix });
  const mediaDel = await Media.deleteMany({ publicId: prefix });
  console.log(`\nRemoved ${posts.deletedCount} demo stories and ${mediaDel.deletedCount} images.`);
}

async function main() {
  const mode = process.argv[2];
  if (mode !== "add" && mode !== "remove") {
    console.log("Usage: npm run demo:add  |  npm run demo:remove");
    process.exit(1);
  }
  await connectMongo(required("MONGODB_URI"));
  try {
    await (mode === "add" ? add() : remove());
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((e) => {
  console.error("✖", e instanceof Error ? e.message : e);
  process.exit(1);
});
