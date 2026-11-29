import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { timestamps } from "./_shared";

/**
 * What the bot knows about a WhatsApp number (customer or staff): when it last wrote to us,
 * which opens the 24-hour customer service window, and whether messages to it bounce.
 */
export const whatsappContact = pgTable("whatsapp_contact", {
  /** International digits, as Meta sends them in `from` / `recipient_id`. */
  phone: text("phone").primaryKey(),
  /**
   * Business-scoped user id ("MA.1483…"), learned from a message carrying both. Users with a
   * WhatsApp username write to us without their phone, so this is how staff are still recognised.
   */
  userId: text("user_id").unique(),
  lastInboundAt: timestamp("last_inbound_at", { withTimezone: true }),
  /** Set when Meta reports the number can't receive messages (not on WhatsApp); cleared when it writes to us. */
  undeliverableAt: timestamp("undeliverable_at", { withTimezone: true }),
  ...timestamps(),
});

/** Ids of the inbound messages already handled: Meta retries webhooks, a button tap must apply once. */
export const whatsappInbound = pgTable("whatsapp_inbound", {
  messageId: text("message_id").primaryKey(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});
