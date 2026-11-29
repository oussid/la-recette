import "server-only";
import { z } from "zod";
import { isInternationalPhone, normalizePhone } from "@/lib/phone";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 chars"),
  BETTER_AUTH_URL: z.url(),
  // Cloudinary is optional so the app runs before it's linked; uploads are disabled until set.
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().optional(),
  // Resend sends the password reset emails. Without a key, development prints them to the console instead.
  RESEND_API_KEY: z.string().optional(),
  // Sender, on a domain verified in Resend. Resend's test sender only delivers to the Resend account's own address.
  EMAIL_FROM: z.string().optional(),
  // Restaurant's WhatsApp number: Moroccan (0612345678) or international (212612345678). Checkout is disabled until set.
  // The admin settings can override it.
  WHATSAPP_NUMBER: z
    .string()
    .transform(normalizePhone)
    .refine((v) => v === "" || isInternationalPhone(v), "Use 0612345678 or international format, e.g. 212612345678")
    .optional(),
});

// `next build` imports server modules without runtime secrets; the builder stage sets this flag.
const skip = process.env.SKIP_ENV_VALIDATION === "1";
const parsed = skip ? null : schema.safeParse(process.env);

if (parsed && !parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables");
}

export const env = (parsed?.data ?? process.env) as z.infer<typeof schema>;

export const cloudinaryEnabled = Boolean(
  env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET && env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
);

export const emailFrom = env.EMAIL_FROM || "La Recette <onboarding@resend.dev>";

/** Digits only, ready for wa.me links; null when not set. The number saved in the admin settings wins. */
export const envWhatsappNumber = env.WHATSAPP_NUMBER || null;
