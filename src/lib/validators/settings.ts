import { z } from "zod";
import { DAYS_PER_WEEK, TIME_PATTERN } from "@/lib/opening-hours";
import { isInternationalPhone, normalizePhone } from "@/lib/phone";
import { optionalText, price, translationsInput } from "./common";

const time = z.string().regex(TIME_PATTERN, "validation.time");

const dayHours = z
  .object({ open: z.boolean(), opens: time, closes: time })
  .refine((d) => !d.open || d.opens !== d.closes, {
    message: "validation.closesAtOpening",
    path: ["closes"],
  });

const shortText = (max: number) => z.string().trim().min(1, "validation.required").max(max);

/** The restaurant's settings, as the admin edits them and the server stores them. */
export const settingsInput = z
  .object({
    acceptingOrders: z.boolean(),
    pauseMessage: optionalText(200),
    whatsappNumber: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => v === "" || isInternationalPhone(v), "validation.phone")
      .transform((v) => v || null)
      .nullable(),

    deliveryEnabled: z.boolean(),
    deliveryFee: price,
    /** Smallest subtotal accepted for a delivery; 0 for none. */
    deliveryMinimum: price,
    deliveryEta: shortText(40),
    pickupEnabled: z.boolean(),
    pickupAddress: optionalText(200),

    hoursEnabled: z.boolean(),
    openingHours: z.array(dayHours).length(DAYS_PER_WEEK),

    district: shortText(60),
    city: shortText(60),
    /** The customer-facing texts in other languages. */
    translations: translationsInput({ pauseMessage: 200, deliveryEta: 40, pickupAddress: 200, district: 60, city: 60 }),
  })
  .refine((s) => s.deliveryEnabled || s.pickupEnabled, {
    message: "validation.noFulfilment",
    path: ["pickupEnabled"],
  });

export type SettingsInput = z.input<typeof settingsInput>;
export type StoreSettings = z.output<typeof settingsInput>;
