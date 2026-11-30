import { z } from "zod";
import { MODIFIER_KINDS } from "@/lib/modifier-kinds";
import { DEAL_DISCOUNT_MAX, DEAL_DISCOUNT_MIN } from "@/lib/pricing";
import { imageInput, name, optionalText, price, sortOrder, translationsInput, uuid } from "./common";

const base = {
  name,
  description: optionalText(),
  translations: translationsInput({ name: 120, description: 1000 }),
  isActive: z.boolean().default(true),
  image: imageInput,
};

export const categoryInput = z.object(base);
export type CategoryInput = z.input<typeof categoryInput>;

/** A product's section. Without a `label` it shows its group's title, and has no translations of its own. */
export const sectionInput = z
  .object({
    id: uuid.optional(),
    groupId: uuid,
    label: optionalText(120),
    translations: translationsInput({ label: 120 }),
    minSelect: z.int().min(0).max(50),
    maxSelect: z.int().min(1).max(50),
    included: z.boolean().default(false),
    maxPerOption: z.int().min(1).max(10).default(1),
    sortOrder,
  })
  .refine((s) => s.minSelect <= s.maxSelect, { message: "validation.minAboveMax", path: ["minSelect"] })
  .transform((s) => (s.label ? s : { ...s, translations: {} }));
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
  includedTitle: optionalText(120),
  paidTitle: optionalText(120),
  translations: translationsInput({ name: 120, includedTitle: 120, paidTitle: 120 }),
  kind: z.enum(MODIFIER_KINDS),
  isActive: z.boolean().default(true),
  options: z
    .array(
      z.object({
        id: uuid.optional(),
        name,
        translations: translationsInput({ name: 120 }),
        price,
        isAvailable: z.boolean().default(true),
        sortOrder,
      }),
    )
    .min(1, "validation.optionsMin")
    .max(100),
});
export type ModifierGroupInput = z.input<typeof modifierGroupInput>;

export const dealInput = z
  .object({
    ...base,
    discountPercent: z
      .int("validation.discount")
      .min(DEAL_DISCOUNT_MIN, "validation.discountMin")
      .max(DEAL_DISCOUNT_MAX, "validation.discountMax"),
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
    slots: z
      .array(
        z.object({
          id: uuid.optional(),
          name,
          translations: translationsInput({ name: 120 }),
          sortOrder,
          products: z
            .array(z.object({ productId: uuid }))
            .min(1, "validation.slotProductsMin")
            .max(100),
        }),
      )
      .min(1, "validation.slotsMin")
      .max(10),
  })
  .refine((d) => !d.startsAt || !d.endsAt || d.startsAt < d.endsAt, {
    message: "validation.endBeforeStart",
    path: ["endsAt"],
  });
export type DealInput = z.input<typeof dealInput>;

/** A list's new order: every row's id, top to bottom. */
export const reorderInput = z.object({ ids: z.array(uuid).min(1).max(500) });
export const productReorderInput = reorderInput.extend({ categoryId: uuid });

export const idInput = z.object({ id: uuid });

/** Catalog records that can be shown on or hidden from the menu with a single switch. */
export const VISIBILITY_ENTITIES = ["category", "product", "deal", "modifier"] as const;
export type VisibilityEntity = (typeof VISIBILITY_ENTITIES)[number];
export const visibilityInput = z.object({ entity: z.enum(VISIBILITY_ENTITIES), id: uuid, isActive: z.boolean() });
