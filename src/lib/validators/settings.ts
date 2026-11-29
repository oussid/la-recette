import { z } from "zod";
import { DAY_NAMES, TIME_PATTERN } from "@/lib/opening-hours";
import { isInternationalPhone, normalizePhone, PHONE_HINT } from "@/lib/phone";
import { optionalText, price } from "./common";

const time = z.string().regex(TIME_PATTERN, "Heure invalide, ex. 18:30");

const dayHours = z
  .object({ open: z.boolean(), opens: time, closes: time })
  .refine((d) => !d.open || d.opens !== d.closes, {
    message: "La fermeture doit différer de l'ouverture",
    path: ["closes"],
  });

const shortText = (max: number) => z.string().trim().min(1, "Obligatoire").max(max);

/** The restaurant's settings, as the admin edits them and the server stores them. */
export const settingsInput = z
  .object({
    acceptingOrders: z.boolean(),
    pauseMessage: optionalText(200),
    whatsappNumber: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => v === "" || isInternationalPhone(v), PHONE_HINT)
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
    openingHours: z.array(dayHours).length(DAY_NAMES.length),

    district: shortText(60),
    city: shortText(60),
  })
  .refine((s) => s.deliveryEnabled || s.pickupEnabled, {
    message: "Proposez au moins la livraison ou le retrait",
    path: ["pickupEnabled"],
  });

export type SettingsInput = z.input<typeof settingsInput>;
export type StoreSettings = z.output<typeof settingsInput>;
