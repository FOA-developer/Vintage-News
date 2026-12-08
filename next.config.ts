import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Mongoose and bcrypt are server-only; keep them out of the bundler.
  serverExternalPackages: ["mongoose", "bcryptjs"],
};

export default nextConfig;
