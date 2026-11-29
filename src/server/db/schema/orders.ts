import { relations } from "drizzle-orm";
import { type AnyPgColumn, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { FULFILMENT_TYPES, ORDER_STATUSES } from "../../../lib/order-status";
import { id, money, timestamps } from "./_shared";
import { user } from "./auth";
import { deal } from "./deals";
import { product } from "./menu";

export const orderStatus = pgEnum("order_status", ORDER_STATUSES);
export const fulfilmentType = pgEnum("fulfilment_type", FULFILMENT_TYPES);
export const paymentMethod = pgEnum("payment_method", ["cod"]);

export const order = pgTable(
  "order",
  {
    id: id(),
    /** Short human-friendly number, quoted in the WhatsApp message so staff can match the chat. */
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity({ startWith: 1001 }),
    /** Null for guest checkout. */
    userId: text("user_id").references(() => user.id, { onDelete: "restrict" }),
    status: orderStatus("status").notNull().default("PENDING"),
    fulfilment: fulfilmentType("fulfilment").notNull(),
    customerName: text("customer_name").notNull(),
    /**
     * International digits. Asked at checkout when the WhatsApp bot is on; null for wa.me
     * orders, where the customer's number is the WhatsApp sender.
     */
    phone: text("phone"),
    address: text("address"),
    notes: text("notes"),
    subtotal: money("subtotal"),
    deliveryFee: money("delivery_fee"),
    total: money("total"),
    paymentMethod: paymentMethod("payment_method").notNull().default("cod"),
    /** Random secret returned once to the guest browser; lets it replace its own still-pending order. */
    guestToken: text("guest_token"),
    /** Random secret in the guest's tracking link (/suivi/<token>). Unlike guestToken, it is kept for good. */
    trackingToken: text("tracking_token").unique(),
    // --- WhatsApp follow-up: the customer writes to the bot first, so updates are free and wanted ---
    /** Short code in the "Suivre sur WhatsApp" message; proves the sender has the order's page. */
    whatsappCode: text("whatsapp_code"),
    /** Where updates go once the customer wrote to the bot: their phone, or their user id ("MA.1483…"). Null = not followed. */
    whatsappTo: text("whatsapp_to"),
    /** The follower's user id, to recognise them when they write back without their phone. */
    whatsappUserId: text("whatsapp_user_id"),
    /** Their last message: updates are only sent within 24 hours of it (WhatsApp's free window). */
    whatsappLastInboundAt: timestamp("whatsapp_last_inbound_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    index("order_status_created_idx").on(t.status, t.createdAt.desc()),
    index("order_user_idx").on(t.userId, t.createdAt.desc()),
    index("order_whatsapp_to_idx").on(t.whatsappTo),
  ],
);

/** Snapshot of what was ordered — never joins back to live menu prices. */
export const orderItem = pgTable(
  "order_item",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    parentItemId: uuid("parent_item_id").references((): AnyPgColumn => orderItem.id, {
      onDelete: "cascade",
    }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    dealId: uuid("deal_id").references(() => deal.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    unitPrice: money("unit_price"),
    quantity: integer("quantity").notNull().default(1),
    lineTotal: money("line_total"),
  },
  (t) => [index("order_item_order_idx").on(t.orderId)],
);

export const orderItemModifier = pgTable(
  "order_item_modifier",
  {
    id: id(),
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => orderItem.id, { onDelete: "cascade" }),
    sectionLabel: text("section_label").notNull(),
    optionName: text("option_name").notNull(),
    quantity: integer("quantity").notNull().default(1),
    chargedPrice: money("charged_price"),
  },
  (t) => [index("oim_item_idx").on(t.orderItemId)],
);

export const orderRelations = relations(order, ({ many, one }) => ({
  items: many(orderItem),
  user: one(user, { fields: [order.userId], references: [user.id] }),
}));

export const orderItemRelations = relations(orderItem, ({ one, many }) => ({
  order: one(order, { fields: [orderItem.orderId], references: [order.id] }),
  parent: one(orderItem, {
    fields: [orderItem.parentItemId],
    references: [orderItem.id],
    relationName: "children",
  }),
  children: many(orderItem, { relationName: "children" }),
  modifiers: many(orderItemModifier),
}));

export const orderItemModifierRelations = relations(orderItemModifier, ({ one }) => ({
  item: one(orderItem, { fields: [orderItemModifier.orderItemId], references: [orderItem.id] }),
}));
