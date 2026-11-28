import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import type { z } from "zod";
import { CUSTOMER_CANCELLABLE, canTransition, type OrderStatus } from "@/lib/order-status";
import type { PricedModifier } from "@/lib/pricing";
import type { checkoutInput } from "@/lib/validators/cart";
import { ActionError } from "@/server/actions/define-action";
import { requireAdmin, type SessionUser } from "@/server/auth/session";
import type { Tx } from "@/server/db/client";
import { db } from "@/server/db";
import { order, orderItem, orderItemModifier } from "@/server/db/schema";
import { quoteCart } from "./cart-pricing";
import { notFoundError } from "./_helpers";

const DELIVERY_FEE = 0; // flat for now; delivery zones come later

async function insertModifiers(tx: Tx, orderItemId: string, modifiers: PricedModifier[]) {
  if (modifiers.length) await tx.insert(orderItemModifier).values(modifiers.map((m) => ({ ...m, orderItemId })));
}

export async function placeOrder(user: SessionUser, input: z.output<typeof checkoutInput>) {
  const quote = await quoteCart(input.lines);
  const failed = quote.lines.find((l) => !l.ok);
  if (failed && !failed.ok) throw new ActionError(failed.error);

  const deliveryFee = input.fulfilment === "delivery" ? DELIVERY_FEE : 0;

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(order)
      .values({
        userId: user.id,
        fulfilment: input.fulfilment,
        customerName: input.customerName,
        phone: input.phone,
        address: input.fulfilment === "delivery" ? input.address : null,
        notes: input.notes,
        subtotal: quote.subtotal,
        deliveryFee,
        total: quote.subtotal + deliveryFee,
      })
      .returning({ id: order.id });

    for (const entry of quote.lines) {
      if (!entry.ok) continue;
      const line = entry.line;
      const [item] = await tx
        .insert(orderItem)
        .values({
          orderId: created.id,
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
            orderId: created.id,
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
    return created;
  });
}

function findOrders(where: ReturnType<typeof and>, limit = 100) {
  return db.query.order.findMany({ where, orderBy: [desc(order.createdAt)], limit });
}

function findOrderDetail(where: ReturnType<typeof and>) {
  return db.query.order.findFirst({
    where,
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

export async function cancelMyOrder(user: SessionUser, id: string) {
  const [row] = await db
    .update(order)
    .set({ status: "CANCELLED" })
    .where(and(eq(order.id, id), eq(order.userId, user.id), inArray(order.status, [...CUSTOMER_CANCELLABLE])))
    .returning({ id: order.id });
  if (!row) throw new ActionError("This order can no longer be cancelled");
}

export async function listOrdersAdmin(status?: OrderStatus) {
  await requireAdmin();
  return findOrders(status ? eq(order.status, status) : undefined, 200);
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
  if (!current) notFoundError("Order");
  if (!canTransition(current.status, to, current.fulfilment)) {
    throw new ActionError(`Cannot move from ${current.status} to ${to}`);
  }
  // Compare-and-set on the previous status guards against concurrent updates.
  const [row] = await db
    .update(order)
    .set({ status: to })
    .where(and(eq(order.id, id), eq(order.status, current.status)))
    .returning({ id: order.id });
  if (!row) throw new ActionError("Order was updated by someone else, refresh and retry");
}
