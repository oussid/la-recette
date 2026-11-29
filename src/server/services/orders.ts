import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { whatsappBot, whatsappNumber } from "@/env";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE, canTransition, STATUS_LABELS, type OrderStatus } from "@/lib/order-status";
import type { PricedModifier } from "@/lib/pricing";
import { deliveryFeeFor } from "@/lib/restaurant";
import type { orderInput } from "@/lib/validators/cart";
import { buildOrderMessage, whatsappUrl } from "@/lib/whatsapp";
import { FOLLOW_CODE_ALPHABET, FOLLOW_CODE_LENGTH, followMessage } from "@/lib/whatsapp-bot";
import { ActionError } from "@/server/actions/define-action";
import { requireAdmin, type SessionUser } from "@/server/auth/session";
import type { Tx } from "@/server/db/client";
import { db } from "@/server/db";
import { order, orderItem, orderItemModifier } from "@/server/db/schema";
import { quoteCart } from "./cart-pricing";
import { alertCustomerCancelled, alertNewOrder, updateCustomer } from "./whatsapp-notify";
import { notFoundError } from "./_helpers";

const TIME_ZONE = "Africa/Casablanca";

async function insertModifiers(tx: Tx, orderItemId: string, modifiers: PricedModifier[]) {
  if (modifiers.length) await tx.insert(orderItemModifier).values(modifiers.map((m) => ({ ...m, orderItemId })));
}

/** How checkout works: through the WhatsApp bot, through a wa.me link the customer sends, or not at all. */
export const checkoutMode = (): "bot" | "link" | null => (whatsappBot ? "bot" : whatsappNumber ? "link" : null);

const secret = () => randomBytes(24).toString("base64url");
const followCode = () => Array.from({ length: FOLLOW_CODE_LENGTH }, () => FOLLOW_CODE_ALPHABET[randomInt(FOLLOW_CODE_ALPHABET.length)]).join("");

/**
 * Saves the order (guest or signed-in). With the bot, staff get it on WhatsApp right away and
 * `url` is null; without it, `url` is the wa.me link with the order typed in for the customer
 * to send. Either way the message is built from the same priced lines that are saved, so what
 * the restaurant reads always matches the dashboard.
 */
export async function placeOrder(user: SessionUser | null, input: z.output<typeof orderInput>) {
  const mode = checkoutMode();
  if (!mode) throw new ActionError("La commande en ligne n'est pas encore disponible");
  const bot = mode === "bot";
  if (bot && !input.phone) throw new ActionError("Indiquez votre numéro de téléphone");
  const phone = bot ? input.phone : null;

  const quote = await quoteCart(input.lines);
  const failed = quote.lines.find((l) => !l.ok);
  if (failed && !failed.ok) throw new ActionError(failed.error);
  const lines = quote.lines.flatMap((l) => (l.ok ? [l.line] : []));

  const deliveryFee = deliveryFeeFor(input.fulfilment);
  const address = input.fulfilment === "delivery" ? input.address : null;
  const guestToken = secret();
  const trackingToken = secret();

  const created = await db.transaction(async (tx) => {
    // Only a still-pending order holding the matching secret can be replaced (wa.me flow:
    // the customer edited before sending; with the bot the order has already reached staff).
    const [replaced] = input.replace && !bot
      ? await tx
          .update(order)
          .set({ status: "CANCELLED", guestToken: null })
          .where(and(eq(order.id, input.replace.id), eq(order.guestToken, input.replace.token), eq(order.status, "PENDING")))
          .returning({ number: order.number })
      : [];

    const [row] = await tx
      .insert(order)
      .values({
        userId: user?.id ?? null,
        fulfilment: input.fulfilment,
        customerName: input.customerName,
        phone,
        whatsappCode: bot ? followCode() : null,
        address,
        notes: input.notes,
        subtotal: quote.subtotal,
        deliveryFee,
        total: quote.subtotal + deliveryFee,
        guestToken,
        trackingToken,
      })
      .returning({ id: order.id, number: order.number });

    for (const line of lines) {
      const [item] = await tx
        .insert(orderItem)
        .values({
          orderId: row.id,
          productId: line.type === "product" ? line.refId : null,
          dealId: line.type === "deal" ? line.refId : null,
          name: line.name,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.lineTotal,
        })
        .returning({ id: orderItem.id });
      await insertModifiers(tx, item.id, line.modifiers);

      // Deal components: quantity is per deal unit; the parent's quantity multiplies them.
      for (const c of line.components) {
        const [child] = await tx
          .insert(orderItem)
          .values({
            orderId: row.id,
            parentItemId: item.id,
            productId: c.productId,
            name: c.name,
            unitPrice: c.unitPrice,
            quantity: 1,
            lineTotal: c.unitPrice,
          })
          .returning({ id: orderItem.id });
        await insertModifiers(tx, child.id, c.modifiers);
      }
    }
    return { ...row, replaces: replaced?.number ?? null };
  });

  const message = buildOrderMessage({
    number: created.number,
    replaces: created.replaces,
    fulfilment: input.fulfilment,
    customerName: input.customerName,
    phone,
    address,
    notes: input.notes,
    lines,
    subtotal: quote.subtotal,
    deliveryFee,
    total: quote.subtotal + deliveryFee,
  });

  const total = quote.subtotal + deliveryFee;
  if (bot) {
    alertNewOrder({ ...created, status: "PENDING", fulfilment: input.fulfilment, customerName: input.customerName, total, message });
  }
  return {
    id: created.id,
    number: created.number,
    token: guestToken,
    trackingToken,
    url: whatsappNumber && !bot ? whatsappUrl(whatsappNumber, message) : null,
  };
}

const listColumns = {
  id: true,
  number: true,
  status: true,
  fulfilment: true,
  customerName: true,
  phone: true,
  address: true,
  total: true,
  createdAt: true,
} as const;

function findOrders(where: SQL | undefined, limit = 100) {
  return db.query.order.findMany({
    where,
    columns: listColumns,
    orderBy: [desc(order.createdAt)],
    limit,
    with: { items: { where: isNull(orderItem.parentItemId), columns: { name: true, quantity: true } } },
  });
}
export type OrderRow = Awaited<ReturnType<typeof findOrders>>[number];

function findOrderDetail(where: SQL | undefined) {
  return db.query.order.findFirst({
    where,
    columns: { guestToken: false, trackingToken: false },
    with: {
      items: {
        where: isNull(orderItem.parentItemId),
        with: { modifiers: true, children: { with: { modifiers: true } } },
      },
    },
  });
}
export type OrderDetail = NonNullable<Awaited<ReturnType<typeof findOrderDetail>>>;

// Customer reads are always scoped to the session user's id.
export const listMyOrders = (user: SessionUser) => findOrders(eq(order.userId, user.id), 50);
export const getMyOrder = (user: SessionUser, id: string) =>
  findOrderDetail(and(eq(order.id, id), eq(order.userId, user.id)));

/** Guest tracking page: the order behind a /suivi/<token> link. */
export const getTrackedOrder = (token: string) => findOrderDetail(eq(order.trackingToken, token));

async function cancelByCustomer(where: SQL | undefined) {
  const [row] = await db
    .update(order)
    .set({ status: "CANCELLED", guestToken: null })
    .where(and(where, inArray(order.status, [...CUSTOMER_CANCELLABLE])))
    .returning({ id: order.id, number: order.number, phone: order.phone });
  if (!row) throw new ActionError("Cette commande ne peut plus être annulée");
  if (row.phone) alertCustomerCancelled(row);
}

export const cancelMyOrder = (user: SessionUser, id: string) => cancelByCustomer(and(eq(order.id, id), eq(order.userId, user.id)));

/** A guest cancels from their tracking link, while the restaurant hasn't confirmed yet. */
export const cancelTrackedOrder = (token: string) => cancelByCustomer(eq(order.trackingToken, token));

/** Dashboard filter: "active" (still to handle), "all", or one status. */
export type OrderFilter = "active" | "all" | OrderStatus;

export async function listOrdersAdmin(filter: OrderFilter) {
  await requireAdmin();
  const where =
    filter === "all" ? undefined : filter === "active" ? inArray(order.status, [...ACTIVE_STATUSES]) : eq(order.status, filter);
  return findOrders(where, 200);
}

const startOfToday = sql`(date_trunc('day', now() at time zone ${TIME_ZONE}) at time zone ${TIME_ZONE})`;

/** Header numbers for the dashboard: today's orders and takings, and the queue per status. Takings only count finished (completed) orders. */
export async function getOrderStatsAdmin() {
  await requireAdmin();
  const [[today], byStatus] = await Promise.all([
    db
      .select({
        orders: count(),
        revenue: sql<number>`coalesce(sum(${order.total}) filter (where ${order.status} = 'COMPLETED'), 0)`.mapWith(Number),
      })
      .from(order)
      .where(and(gte(order.createdAt, startOfToday), ne(order.status, "CANCELLED"))),
    db
      .select({ status: order.status, n: count() })
      .from(order)
      .where(inArray(order.status, [...ACTIVE_STATUSES]))
      .groupBy(order.status),
  ]);
  const queue = Object.fromEntries(byStatus.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>;
  return { todayOrders: today.orders, todayRevenue: today.revenue, queue };
}

/** Orders waiting for a confirmation, for the badge in the admin nav. */
export async function countPendingOrdersAdmin() {
  await requireAdmin();
  return db.$count(order, eq(order.status, "PENDING"));
}

export async function getOrderAdmin(id: string) {
  await requireAdmin();
  return findOrderDetail(eq(order.id, id));
}

/**
 * Moves an order to `to`, from the dashboard or a WhatsApp button (callers check who may), and
 * tells the customer on WhatsApp when they asked for it.
 */
export async function updateOrderStatus(id: string, to: OrderStatus) {
  const current = await db.query.order.findFirst({
    where: eq(order.id, id),
    columns: { status: true, fulfilment: true },
  });
  if (!current) notFoundError("Commande");
  if (!canTransition(current.status, to, current.fulfilment)) {
    throw new ActionError(`Impossible de passer de « ${STATUS_LABELS[current.status]} » à « ${STATUS_LABELS[to]} »`);
  }
  // Compare-and-set on the previous status guards against concurrent updates.
  // Once staff handle the order, the guest can no longer replace it.
  const [row] = await db
    .update(order)
    .set({ status: to, guestToken: null })
    .where(and(eq(order.id, id), eq(order.status, current.status)))
    .returning(botColumns);
  if (!row) throw new ActionError("La commande a été modifiée entre-temps, actualisez la page");
  updateCustomer(row);
  return row;
}

const botColumns = {
  id: order.id,
  number: order.number,
  status: order.status,
  fulfilment: order.fulfilment,
  customerName: order.customerName,
  trackingToken: order.trackingToken,
  whatsappTo: order.whatsappTo,
  whatsappLastInboundAt: order.whatsappLastInboundAt,
};

// --- Reads for the WhatsApp bot (the webhook authenticates the sender, not a session) ---

export const getOrderForBot = async (id: string) => (await db.select(botColumns).from(order).where(eq(order.id, id)))[0];

/** Staff texted the bot: the orders still to handle, oldest first. */
export const listActiveOrdersForBot = () =>
  db
    .select({ id: order.id, number: order.number, status: order.status, customerName: order.customerName })
    .from(order)
    .where(inArray(order.status, [...ACTIVE_STATUSES]))
    .orderBy(order.createdAt)
    .limit(15);

// --- Customers following their order on WhatsApp ---

/** A chat on WhatsApp: the sender's phone (when Meta gives it) and their user id. */
export type Chat = { to: string; phone: string | null; userId: string | null };

/** The orders that chat follows. */
const followedBy = (chat: Chat) =>
  or(
    eq(order.whatsappTo, chat.to),
    chat.phone ? eq(order.whatsappTo, chat.phone) : undefined,
    chat.userId ? eq(order.whatsappUserId, chat.userId) : undefined,
  );

/**
 * The customer sent the "Suivre sur WhatsApp" message: updates for that order now go to this
 * chat, for 24 hours from now. The code proves they have the order's page. Finished orders
 * can't be followed any more. Returns the order, or null when number and code don't match.
 */
export async function followOrder(chat: Chat, number: number, code: string) {
  const [row] = await db
    .update(order)
    .set({ whatsappTo: chat.to, whatsappUserId: chat.userId, whatsappLastInboundAt: new Date() })
    .where(and(eq(order.number, number), eq(order.whatsappCode, code)))
    .returning(botColumns);
  return row ?? null;
}

/** Any later message from a follower reopens the 24-hour window of the orders they follow. */
export async function touchFollowedOrders(chat: Chat) {
  return db
    .update(order)
    .set({ whatsappLastInboundAt: new Date() })
    .where(and(followedBy(chat), gte(order.createdAt, sql`now() - interval '7 days'`)))
    .returning(botColumns);
}

/** "STOP": no more updates to this chat. Returns how many orders it followed. */
export async function unfollowOrders(chat: Chat) {
  const rows = await db
    .update(order)
    .set({ whatsappTo: null, whatsappUserId: null, whatsappLastInboundAt: null })
    .where(and(followedBy(chat), isNotNull(order.whatsappTo)))
    .returning({ id: order.id });
  return rows.length;
}

/** The "Suivre sur WhatsApp" link for an order still in progress, or null (bot off, or already followed). */
export function followLink(o: { number: number; status: OrderStatus; whatsappCode: string | null; whatsappTo: string | null }) {
  if (!whatsappBot || !o.whatsappCode || o.whatsappTo || !ACTIVE_STATUSES.includes(o.status)) return null;
  return whatsappUrl(whatsappBot.botNumber, followMessage(o.number, o.whatsappCode));
}
