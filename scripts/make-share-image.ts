/**
 * Build the default link-preview image (1200x630) used when an article has no featured image
 * and no share image is set in Admin > SEO. Run: npx tsx scripts/make-share-image.ts
 */
import sharp from "sharp";

const W = 1200;
const H = 630;

async function main() {
  const logo = await sharp("public/brand/logo.jpeg")
    .extract({ left: 8, top: 8, width: 749 - 16, height: 1024 - 16 }) // drop the thin edge line in the source
    .resize({ height: 460 }).toBuffer();
  const meta = await sharp(logo).metadata();
  const frame = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#000000"/>
      <rect x="0" y="0" width="${W}" height="56" fill="#1B6B2F"/>
      <rect x="0" y="56" width="${W}" height="4" fill="#C9A04A"/>
      <rect x="0" y="${H - 108}" width="${W}" height="4" fill="#C9A04A"/>
      <rect x="0" y="${H - 104}" width="${W}" height="104" fill="#1B6B2F"/>
      <text x="${W / 2}" y="${H - 40}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif"
        font-size="40" font-weight="bold" fill="#FFFFFF">Credible News as it Happens.</text>
    </svg>`,
  );
  await sharp(frame)
    .composite([{ input: logo, left: Math.round((W - (meta.width ?? 0)) / 2), top: 62 }])
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile("public/brand/share-default.jpg");
  console.log("✔ public/brand/share-default.jpg");
}

main();
