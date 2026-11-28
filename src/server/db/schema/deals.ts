import { relations, sql } from "drizzle-orm";
import { check, index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { id, imageColumns, isActive, money, sortOrder, timestamps } from "./_shared";
import { product } from "./menu";

/** Combo bundle: fixed price, customer picks one product per slot. */
export const deal = pgTable(
  "deal",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    price: money("price"),
    ...imageColumns(),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    sortOrder: sortOrder(),
    isActive: isActive(),
    ...timestamps(),
  },
  (t) => [check("deal_price_positive", sql`${t.price} >= 0`)],
);

export const dealSlot = pgTable(
  "deal_slot",
  {
    id: id(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deal.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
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
    extraPrice: money("extra_price"),
  },
  (t) => [
    primaryKey({ columns: [t.slotId, t.productId] }),
    check("dsp_extra_price_positive", sql`${t.extraPrice} >= 0`),
  ],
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
