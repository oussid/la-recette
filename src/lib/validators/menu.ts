import { z } from "zod";
import { MODIFIER_KINDS } from "@/lib/modifier-kinds";
import { DEAL_DISCOUNT_MAX, DEAL_DISCOUNT_MIN } from "@/lib/pricing";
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
    included: z.boolean().default(false),
    maxPerOption: z.int().min(1).max(10).default(1),
    sortOrder,
  })
  .refine((s) => s.minSelect <= s.maxSelect, { message: "Le minimum doit être ≤ au maximum", path: ["minSelect"] });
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
    .min(1, "Ajoutez au moins une option")
    .max(100),
});
export type ModifierGroupInput = z.input<typeof modifierGroupInput>;

export const dealInput = z
  .object({
    ...base,
    discountPercent: z
      .int("Réduction invalide")
      .min(DEAL_DISCOUNT_MIN, `Au moins ${DEAL_DISCOUNT_MIN} %`)
      .max(DEAL_DISCOUNT_MAX, `${DEAL_DISCOUNT_MAX} % au maximum`),
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
    slots: z
      .array(
        z.object({
          id: uuid.optional(),
          name,
          sortOrder,
          products: z
            .array(z.object({ productId: uuid }))
            .min(1, "Chaque choix doit proposer au moins un produit")
            .max(100),
        }),
      )
      .min(1, "Ajoutez au moins un choix")
      .max(10),
  })
  .refine((d) => !d.startsAt || !d.endsAt || d.startsAt < d.endsAt, {
    message: "La fin doit être après le début",
    path: ["endsAt"],
  });
export type DealInput = z.input<typeof dealInput>;

export const idInput = z.object({ id: uuid });

/** Catalog records that can be shown on or hidden from the menu with a single switch. */
export const VISIBILITY_ENTITIES = ["category", "product", "deal", "modifier"] as const;
export type VisibilityEntity = (typeof VISIBILITY_ENTITIES)[number];
export const visibilityInput = z.object({ entity: z.enum(VISIBILITY_ENTITIES), id: uuid, isActive: z.boolean() });
