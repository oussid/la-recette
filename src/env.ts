import "server-only";
import { z } from "zod";
import { isPhone, normalizePhone } from "@/lib/phone";

const optional = z.string().trim().optional();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 chars"),
  BETTER_AUTH_URL: z.url(),
  // Cloudinary is optional so the app runs before it's linked; uploads are disabled until set.
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().optional(),
  // Restaurant's WhatsApp number: Moroccan (0612345678) or international (212612345678). Checkout is disabled until set.
  // With the bot configured, this is the bot's own (Cloud API) number.
  WHATSAPP_NUMBER: z
    .string()
    .transform(normalizePhone)
    .refine((v) => v === "" || isPhone(v), "Use 0612345678 or international format, e.g. 212612345678")
    .optional(),

  // --- WhatsApp bot (Meta Cloud API). These five, plus WHATSAPP_NUMBER set to the bot's own
  // number, switch checkout to the bot; until then the wa.me flow above stays in use. ---
  /** System-user (or, in the sandbox, temporary) access token with whatsapp_business_messaging. */
  WHATSAPP_ACCESS_TOKEN: optional,
  /** The sending number's id (API Setup page), not the phone number itself. */
  WHATSAPP_PHONE_NUMBER_ID: optional,
  /** App secret (App settings → Basic); verifies the X-Hub-Signature-256 of webhook calls. */
  WHATSAPP_APP_SECRET: optional,
  /** Any random string; typed into the webhook form in the Meta dashboard too. */
  WHATSAPP_VERIFY_TOKEN: optional,
  /** Staff numbers that get new orders and may tap the status buttons, comma-separated. */
  WHATSAPP_OWNER_NUMBERS: z
    .string()
    .transform((v) => v.split(",").map(normalizePhone).filter(Boolean))
    .refine((list) => list.every(isPhone), "Comma-separated numbers, e.g. 0612345678,212698765432")
    .optional(),
  // Compose passes unset variables as "", which must fall back to the default too.
  /** "1": staff also get status buttons on WhatsApp. Off by default: every reply to a tap is a billed message. */
  WHATSAPP_OWNER_BUTTONS: z.preprocess((v) => v || undefined, z.enum(["0", "1"]).default("0")),
  WHATSAPP_API_VERSION: z.preprocess((v) => v || undefined, z.string().regex(/^v\d+\.\d$/).default("v26.0")),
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

/** Digits only, ready for wa.me links; null when checkout isn't configured. */
export const whatsappNumber = env.WHATSAPP_NUMBER || null;

export type WhatsappBotConfig = {
  /** The bot's own number (international digits): customers write to it to follow their order. */
  botNumber: string;
  accessToken: string;
  phoneNumberId: string;
  appSecret: string;
  verifyToken: string;
  owners: string[];
  /** Staff get status buttons with each order (otherwise a plain alert; they use the dashboard). */
  ownerButtons: boolean;
  apiVersion: string;
  /** Public origin, for the tracking links sent to customers. */
  siteUrl: string;
};

function botConfig(): WhatsappBotConfig | null {
  const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN } = env;
  // Unparsed (a string) when validation is skipped at build time.
  const owners = Array.isArray(env.WHATSAPP_OWNER_NUMBERS) ? env.WHATSAPP_OWNER_NUMBERS : [];
  const botNumber = env.WHATSAPP_NUMBER;
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_APP_SECRET || !WHATSAPP_VERIFY_TOKEN || !owners.length || !botNumber) {
    return null;
  }
  return {
    botNumber,
    accessToken: WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: WHATSAPP_PHONE_NUMBER_ID,
    appSecret: WHATSAPP_APP_SECRET,
    verifyToken: WHATSAPP_VERIFY_TOKEN,
    owners,
    ownerButtons: env.WHATSAPP_OWNER_BUTTONS === "1",
    apiVersion: env.WHATSAPP_API_VERSION ?? "v26.0",
    siteUrl: env.BETTER_AUTH_URL.replace(/\/$/, ""),
  };
}

/**
 * Set when the Meta Cloud API is configured: checkout then saves the order directly, the bot
 * alerts staff, and customers who write to it get their order's updates. Null keeps the wa.me flow.
 */
export const whatsappBot = botConfig();
