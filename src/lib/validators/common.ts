import { z } from "zod";
import { CONTENT_LOCALES } from "@/i18n/config";
import type { Translations } from "@/i18n/content";

/*
 * Messages are written as dictionary keys ("validation.required") and zod's own come from its
 * locale: `validate()` (src/i18n/zod.ts) says both in the user's language, on either side.
 */

export const uuid = z.uuid();
export const name = z.string().trim().min(1, "validation.required").max(120);
export const optionalText = (max = 1000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
/** Money in integer centimes; cap at 100 000 MAD. */
export const price = z.int().min(0).max(10_000_000);
export const sortOrder = z.int().min(0).max(10_000).default(0);

/**
 * Image field on admin forms:
 *  - undefined → keep the current image
 *  - null      → remove it
 *  - object    → a fresh signed Cloudinary upload, verified server-side
 */
export const imageInput = z
  .object({
    publicId: z.string().min(1).max(255),
    version: z.coerce.number().int().positive(),
    signature: z.string().regex(/^[a-f0-9]{40,64}$/),
    width: z.int().positive().max(10_000),
    height: z.int().positive().max(10_000),
  })
  .nullable()
  .optional();
export type ImageInput = z.infer<typeof imageInput>;

/**
 * The other-language versions of an entity's text fields, `{ ar: { name: "…" } }`, each field
 * capped at its own length. Optional throughout: blanks are dropped, and fall back to the source text.
 */
export function translationsInput<F extends string>(maxLengths: Record<F, number>) {
  const fields = Object.fromEntries(Object.entries<number>(maxLengths).map(([f, max]) => [f, z.string().trim().max(max).optional()]));
  const locales = Object.fromEntries(CONTENT_LOCALES.map((l) => [l, z.object(fields).partial().optional()]));
  // Typed by hand: the shape is built from the locales at runtime, which zod can't infer.
  return z
    .object(locales)
    .partial()
    .default({})
    .transform((t) => pruneTranslations(t) as Translations<F>) as unknown as z.ZodType<Translations<F>, Translations<F> | undefined>;
}

function pruneTranslations(translations: Record<string, Record<string, string | undefined> | undefined>) {
  return Object.fromEntries(
    Object.entries(translations).flatMap(([locale, fields]) => {
      const kept = Object.entries(fields ?? {}).filter(([, text]) => text);
      return kept.length ? [[locale, Object.fromEntries(kept)]] : [];
    }),
  );
}
