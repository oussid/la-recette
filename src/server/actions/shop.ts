"use server";

import { z } from "zod";
import { localize } from "@/i18n/content";
import { cartInput, orderInput } from "@/lib/validators/cart";
import { uuid } from "@/lib/validators/common";
import { quoteCart } from "@/server/services/cart-pricing";
import { cancelMyOrder, placeOrder } from "@/server/services/orders";
import { defineAction } from "./define-action";

/** Public: guests can see server-computed prices for their cart, named in their language. */
export const quoteCartAction = defineAction(
  { name: "cart.quote", access: "public", rateLimitPerMinute: 60, schema: z.object({ lines: cartInput }) },
  async ({ lines }, { i18n }) => localize(await quoteCart(lines, i18n), i18n.locale),
);

/** Public: guest checkout. Saves the order and returns the WhatsApp link to send it. */
export const placeOrderAction = defineAction(
  { name: "order.place", access: "public", rateLimitPerMinute: 5, schema: orderInput },
  (input, { user, i18n }) => placeOrder(user, input, i18n),
);

export const cancelOrderAction = defineAction(
  { name: "order.cancel", access: "user", rateLimitPerMinute: 10, schema: z.object({ id: uuid }) },
  ({ id }, { user }) => cancelMyOrder(user, id),
);
