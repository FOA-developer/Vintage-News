import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Mongoose and bcrypt are server-only; keep them out of the bundler.
  serverExternalPackages: ["mongoose", "bcryptjs"],
  // Always put the title/Open Graph/Twitter tags in the page <head> (not streamed in later), so every
  // link-preview bot finds them: WhatsApp, Facebook, X, Telegram, LinkedIn, Pinterest, Viber, Signal,
  // iMessage, and lightweight browsers like Opera Mini. The data is cached, so it costs almost nothing.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
