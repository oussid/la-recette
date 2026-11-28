import { z } from "zod";
import { FULFILMENT_TYPES } from "@/lib/order-status";
import { optionalText, uuid } from "./common";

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
    quantity: z.int().min(1).max(20),
  }),
  z.object({
    type: z.literal("deal"),
    dealId: uuid,
    choices: z.array(z.object({ slotId: uuid, productId: uuid, selections })).min(1).max(10),
    quantity: z.int().min(1).max(20),
  }),
]);
export type CartLineInput = z.input<typeof cartLineInput>;

export const cartInput = z.array(cartLineInput).min(1, "Your cart is empty").max(30);

/** Moroccan mobile/landline: 06/07/05 + 8 digits, or +212 / 00212 prefix. Normalized to +212XXXXXXXXX. */
export const moroccanPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ""))
  .refine((v) => /^(?:\+212|00212|0)[5-7]\d{8}$/.test(v), "Enter a valid Moroccan phone number")
  .transform((v) => `+212${v.replace(/^(?:\+212|00212|0)/, "")}`);

export const checkoutInput = z
  .object({
    fulfilment: z.enum(FULFILMENT_TYPES),
    customerName: z.string().trim().min(2).max(80),
    phone: moroccanPhone,
    address: optionalText(300),
    notes: optionalText(500),
    lines: cartInput,
  })
  .refine((c) => c.fulfilment === "pickup" || !!c.address, {
    message: "Address is required for delivery",
    path: ["address"],
  });
export type CheckoutInput = z.input<typeof checkoutInput>;
