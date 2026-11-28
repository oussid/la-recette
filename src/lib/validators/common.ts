import { z } from "zod";

// French default messages for every schema (client and server); every validator imports this module.
z.config(z.locales.fr());

export const uuid = z.uuid();
export const name = z.string().trim().min(1, "Obligatoire").max(120);
export const optionalText = (max = 1000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lettres minuscules, chiffres et tirets uniquement");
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

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
