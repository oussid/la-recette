import { relations, sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { id, imageColumns, isActive, sortOrder, timestamps, translations } from "./_shared";
import { product } from "./menu";

/**
 * Combo bundle: the customer picks one product per slot and each is sold `discountPercent`
 * off its own base price (paid extras stay full price).
 */
export const deal = pgTable(
  "deal",
  {
    id: id(),
    name: text("name").notNull(),
    description: text("description"),
    translations: translations<"name" | "description">(),
    discountPercent: integer("discount_percent").notNull().default(10),
    ...imageColumns(),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    sortOrder: sortOrder(),
    isActive: isActive(),
    ...timestamps(),
  },
  (t) => [check("deal_discount_percent_range", sql`${t.discountPercent} BETWEEN 1 AND 90`)],
);

export const dealSlot = pgTable(
  "deal_slot",
  {
    id: id(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deal.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    translations: translations<"name">(),
    sortOrder: sortOrder(),
  },
  (t) => [index("deal_slot_deal_idx").on(t.dealId)],
);

export const dealSlotProduct = pgTable(
  "deal_slot_product",
  {
    slotId: uuid("slot_id")
      .notNull()
      .references(() => dealSlot.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.slotId, t.productId] })],
);

export const dealRelations = relations(deal, ({ many }) => ({ slots: many(dealSlot) }));

export const dealSlotRelations = relations(dealSlot, ({ one, many }) => ({
  deal: one(deal, { fields: [dealSlot.dealId], references: [deal.id] }),
  products: many(dealSlotProduct),
}));

export const dealSlotProductRelations = relations(dealSlotProduct, ({ one }) => ({
  slot: one(dealSlot, { fields: [dealSlotProduct.slotId], references: [dealSlot.id] }),
  product: one(product, { fields: [dealSlotProduct.productId], references: [product.id] }),
}));
