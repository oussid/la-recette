import { z } from "zod";
import { FULFILMENT_TYPES } from "@/lib/order-status";
import { isPhone, normalizePhone } from "@/lib/phone";
import { optionalText, uuid } from "./common";

/** Most units of one cart line. */
export const MAX_LINE_QUANTITY = 20;
const lineQuantity = z.int().min(1).max(MAX_LINE_QUANTITY);

export const selectionInput = z.object({
  sectionId: uuid,
  optionId: uuid,
  quantity: z.int().min(1).max(10),
});

const selections = z.array(selectionInput).max(50).default([]);

export const cartLineInput = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("product"),
    productId: uuid,
    selections,
    quantity: lineQuantity,
  }),
  z.object({
    type: z.literal("deal"),
    dealId: uuid,
    choices: z.array(z.object({ slotId: uuid, productId: uuid, selections })).min(1).max(10),
    quantity: lineQuantity,
  }),
]);
export type CartLineInput = z.input<typeof cartLineInput>;

export const cartInput = z.array(cartLineInput).min(1, "Votre panier est vide").max(30);

export const orderInput = z
  .object({
    fulfilment: z.enum(FULFILMENT_TYPES),
    customerName: z.string().trim().min(2, "Indiquez votre nom").max(80),
    /** Asked when checkout goes through the WhatsApp bot (the service requires it then). */
    phone: z
      .string()
      .max(30)
      .transform(normalizePhone)
      .refine((v) => v === "" || isPhone(v), "Numéro invalide, par exemple 06 12 34 56 78")
      .nullish()
      .transform((v) => v || null),
    address: optionalText(300),
    notes: optionalText(500),
    lines: cartInput,
    /** The guest's previous, still-pending order to cancel (they edited and re-sent it). */
    replace: z.object({ id: uuid, token: z.string().min(16).max(64) }).optional(),
  })
  .refine((c) => c.fulfilment === "pickup" || !!c.address, {
    message: "L'adresse est obligatoire pour une livraison",
    path: ["address"],
  });
export type OrderInput = z.input<typeof orderInput>;

/** The secret in a /suivi/<token> tracking link. */
export const trackingToken = z.string().regex(/^[\w-]{20,64}$/);
