import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { WeeklyHours } from "../../../lib/opening-hours";
import { money, translations } from "./_shared";

/**
 * The restaurant's settings: a single row (id 1), written by the admin settings page.
 * Until it's first saved, the app runs on `DEFAULT_SETTINGS`.
 */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: integer("id").primaryKey().default(1),
    acceptingOrders: boolean("accepting_orders").notNull(),
    pauseMessage: text("pause_message"),
    /** International digits; null falls back to the WHATSAPP_NUMBER env var. */
    whatsappNumber: text("whatsapp_number"),
    deliveryEnabled: boolean("delivery_enabled").notNull(),
    deliveryFee: money("delivery_fee"),
    deliveryMinimum: money("delivery_minimum"),
    deliveryEta: text("delivery_eta").notNull(),
    pickupEnabled: boolean("pickup_enabled").notNull(),
    pickupAddress: text("pickup_address"),
    hoursEnabled: boolean("hours_enabled").notNull(),
    openingHours: jsonb("opening_hours").$type<WeeklyHours>().notNull(),
    district: text("district").notNull(),
    city: text("city").notNull(),
    translations: translations<"pauseMessage" | "deliveryEta" | "pickupAddress" | "district" | "city">(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("store_settings_single_row", sql`${t.id} = 1`),
    check("store_settings_fulfilment", sql`${t.deliveryEnabled} or ${t.pickupEnabled}`),
  ],
);
