import { z } from "zod";
import { MODIFIER_KINDS } from "@/lib/modifier-kinds";
import { imageInput, name, optionalText, price, slug, sortOrder, uuid } from "./common";

const base = {
  name,
  slug: slug.optional(),
  description: optionalText(),
  sortOrder,
  isActive: z.boolean().default(true),
  image: imageInput,
};

export const categoryInput = z.object(base);
export type CategoryInput = z.input<typeof categoryInput>;

export const sectionInput = z
  .object({
    id: uuid.optional(),
    groupId: uuid,
    label: name,
    minSelect: z.int().min(0).max(50),
    maxSelect: z.int().min(1).max(50),
    freeQuantity: z.int().min(0).max(50),
    maxPerOption: z.int().min(1).max(10).default(1),
    sortOrder,
  })
  .refine((s) => s.minSelect <= s.maxSelect, { message: "min must be ≤ max", path: ["minSelect"] })
  .refine((s) => s.freeQuantity <= s.maxSelect, { message: "free must be ≤ max", path: ["freeQuantity"] });
export type SectionInput = z.input<typeof sectionInput>;

export const productInput = z.object({
  ...base,
  categoryId: uuid,
  basePrice: price,
  isAvailable: z.boolean().default(true),
  sections: z.array(sectionInput).max(20).default([]),
});
export type ProductInput = z.input<typeof productInput>;

export const modifierGroupInput = z.object({
  name,
  kind: z.enum(MODIFIER_KINDS),
  sortOrder,
  isActive: z.boolean().default(true),
  options: z
    .array(
      z.object({
        id: uuid.optional(),
        name,
        price,
        isAvailable: z.boolean().default(true),
        sortOrder,
      }),
    )
    .min(1, "Add at least one option")
    .max(100),
});
export type ModifierGroupInput = z.input<typeof modifierGroupInput>;

export const dealInput = z
  .object({
    ...base,
    price,
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
    slots: z
      .array(
        z.object({
          id: uuid.optional(),
          name,
          sortOrder,
          products: z
            .array(z.object({ productId: uuid, extraPrice: price.default(0) }))
            .min(1, "Each slot needs at least one product")
            .max(100),
        }),
      )
      .min(1, "Add at least one slot")
      .max(10),
  })
  .refine((d) => !d.startsAt || !d.endsAt || d.startsAt < d.endsAt, {
    message: "End must be after start",
    path: ["endsAt"],
  });
export type DealInput = z.input<typeof dealInput>;

export const idInput = z.object({ id: uuid });
