import "server-only";
import { z } from "zod";

/**
 * Server-side environment variables, validated on first use.
 * MONGODB_URI and AUTH_SECRET are required; the rest are optional until their phase.
 */
const schema = z.object({
  MONGODB_URI: z.string().min(1, "MONGODB_URI is missing. Copy .env.example to .env.local and set it."),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters. See .env.example."),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
});

let cached: z.infer<typeof schema> | null = null;

export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
    }
    cached = parsed.data;
  }
  return cached;
}
