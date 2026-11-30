import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, gte, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { localize, type Localized } from "@/i18n/content";
import type { I18n } from "@/i18n/translator";
import { TIME_ZONE } from "@/lib/opening-hours";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE, canTransition, type OrderStatus } from "@/lib/order-status";
import type { PricedModifier } from "@/lib/pricing";
import { deliveryFeeFor, deliveryShortfall, offeredFulfilments, orderingBlock } from "@/lib/restaurant";
import type { orderInput } from "@/lib/validators/cart";
import { buildOrderMessage, whatsappUrl } from "@/lib/whatsapp";
import { ActionError } from "@/server/actions/define-action";
import { requireAdmin, type SessionUser } from "@/server/auth/session";
import type { Tx } from "@/server/db/client";
import { db } from "@/server/db";
import { order, orderItem, orderItemModifier } from "@/server/db/schema";
import { quoteCart } from "./cart-pricing";
import { notFoundError } from "./_helpers";
import { loadStoreSettings } from "./settings";

async function insertModifiers(tx: Tx, orderItemId: string, modifiers: PricedModifier[]) {
  if (modifiers.length) await tx.insert(orderItemModifier).values(modifiers.map((m) => ({ ...m, translations: m.translations ?? {}, orderItemId })));
}

/**
 * Saves the order (guest or signed-in) and returns the wa.me link with the
 * order typed in, in the restaurant's language (errors stay in the customer's). The message
 * is built from the same priced lines that are saved, so what the restaurant reads always
 * matches the dashboard.
 * Lines are saved in the source language with their translations, to be shown in any.
 * The restaurant's settings are checked here, whatever the checkout page showed.
 */
export async function placeOrder(user: SessionUser | null, input: z.output<typeof orderInput>, i18n: I18n) {
  const settings = localize(await loadStoreSettings(), i18n.locale);
  const blocked = orderingBlock(settings, new Date(), i18n);
  if (blocked) throw ActionError.text(blocked.message);
  const whatsappNumber = settings.whatsappNumber!; // orderingBlock checks it's set
  if (!offeredFulfilments(settings).includes(input.fulfilment)) {
    throw ActionError.key(input.fulfilment === "delivery" ? "errors.deliveryOff" : "errors.pickupOff");
  }

  const quote = await quoteCart(input.lines, i18n);
  const failed = quote.lines.find((l) => !l.ok);
  if (failed && !failed.ok) throw ActionError.text(failed.error);
  const lines = quote.lines.flatMap((l) => (l.ok ? [l.line] : []));

  if (deliveryShortfall(settings, input.fulfilment, quote.subtotal) > 0) {
    throw ActionError.key("errors.deliveryMinimum", { minimum: i18n.money(settings.deliveryMinimum) });
  }

  const deliveryFee = deliveryFeeFor(settings, input.fulfilment);
  const address = input.fulfilment === "delivery" ? input.address : null;
  const guestToken = randomBytes(24).toString("base64url");

  const created = await db.transaction(async (tx) => {
    // Only a still-pending order holding the matching secret can be replaced.
    const [replaced] = input.replace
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
        address,
        notes: input.notes,
        subtotal: quote.subtotal,
        deliveryFee,
        total: quote.subtotal + deliveryFee,
        guestToken,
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
          translations: line.translations ?? {},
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
            translations: c.translations ?? {},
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
    address,
    notes: input.notes,
    lines,
    subtotal: quote.subtotal,
    deliveryFee,
    total: quote.subtotal + deliveryFee,
  });

  return { id: created.id, number: created.number, token: guestToken, url: whatsappUrl(whatsappNumber, message) };
}

const listColumns = {
  id: true,
  number: true,
  status: true,
  fulfilment: true,
  customerName: true,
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
    with: { items: { where: isNull(orderItem.parentItemId), columns: { name: true, translations: true, quantity: true } } },
  });
}
export type OrderRow = Awaited<ReturnType<typeof findOrders>>[number];

function findOrderDetail(where: SQL | undefined) {
  return db.query.order.findFirst({
    where,
    columns: { guestToken: false },
    with: {
      items: {
        where: isNull(orderItem.parentItemId),
        with: { modifiers: true, children: { with: { modifiers: true } } },
      },
    },
  });
}
export type OrderDetail = NonNullable<Awaited<ReturnType<typeof findOrderDetail>>>;
/** An order as shown: its lines named in the viewer's language. */
export type LocalizedOrder = Localized<OrderDetail>;

// Customer reads are always scoped to the session user's id.
export const listMyOrders = (user: SessionUser) => findOrders(eq(order.userId, user.id), 50);
export const getMyOrder = (user: SessionUser, id: string) =>
  findOrderDetail(and(eq(order.id, id), eq(order.userId, user.id)));

export async function cancelMyOrder(user: SessionUser, id: string) {
  const [row] = await db
    .update(order)
    .set({ status: "CANCELLED" })
    .where(and(eq(order.id, id), eq(order.userId, user.id), inArray(order.status, [...CUSTOMER_CANCELLABLE])))
    .returning({ id: order.id });
  if (!row) throw ActionError.key("errors.notCancellable");
}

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

export async function updateOrderStatus(id: string, to: OrderStatus) {
  const current = await db.query.order.findFirst({
    where: eq(order.id, id),
    columns: { status: true, fulfilment: true },
  });
  if (!current) notFoundError();
  if (!canTransition(current.status, to, current.fulfilment)) {
    throw ActionError.key("errors.transition", {
      from: ({ messages }) => messages.orders.status[current.status],
      to: ({ messages }) => messages.orders.status[to],
    });
  }
  // Compare-and-set on the previous status guards against concurrent updates.
  // Once staff handle the order, the guest can no longer replace it.
  const [row] = await db
    .update(order)
    .set({ status: to, guestToken: null })
    .where(and(eq(order.id, id), eq(order.status, current.status)))
    .returning({ id: order.id });
  if (!row) throw ActionError.key("errors.orderChanged");
}
