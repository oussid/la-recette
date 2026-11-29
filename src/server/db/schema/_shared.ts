import { boolean, integer, jsonb, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Translations } from "../../../i18n/content";

/** Reusable column sets — spread into tables to keep schemas DRY. */
export const id = () => uuid("id").primaryKey().defaultRandom();

export const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const imageColumns = () => ({
  imagePublicId: text("image_public_id"),
  imageWidth: integer("image_width"),
  imageHeight: integer("image_height"),
});

/**
 * Other-language versions of a row's text columns, `{ ar: { name: "…" } }`; the columns themselves
 * hold the source language (French). A new language needs no migration.
 */
export const translations = <F extends string>() => jsonb("translations").$type<Translations<F>>().notNull().default({});

export const sortOrder = () => integer("sort_order").notNull().default(0);
export const isActive = () => boolean("is_active").notNull().default(true);

/** Money is always stored as integer centimes (MAD). */
export const money = (name: string) => integer(name).notNull().default(0);
