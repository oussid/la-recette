"use server";

import { z } from "zod";
import { cartInput, orderInput, trackingToken } from "@/lib/validators/cart";
import { uuid } from "@/lib/validators/common";
import { quoteCart } from "@/server/services/cart-pricing";
import { cancelMyOrder, cancelTrackedOrder, placeOrder } from "@/server/services/orders";
import { defineAction } from "./define-action";

/** Public: guests can see server-computed prices for their cart. */
export const quoteCartAction = defineAction(
  { name: "cart.quote", access: "public", rateLimitPerMinute: 60, schema: z.object({ lines: cartInput }) },
  ({ lines }) => quoteCart(lines),
);

/** Public: guest checkout. Saves the order; returns the tracking token, and the wa.me link when the bot is off. */
export const placeOrderAction = defineAction(
  { name: "order.place", access: "public", rateLimitPerMinute: 5, schema: orderInput },
  (input, { user }) => placeOrder(user, input),
);

export const cancelOrderAction = defineAction(
  { name: "order.cancel", access: "user", rateLimitPerMinute: 10, schema: z.object({ id: uuid }) },
  ({ id }, { user }) => cancelMyOrder(user, id),
);

/** Public: a guest cancels from their tracking link; the token is the authorisation. */
export const cancelTrackedOrderAction = defineAction(
  { name: "order.cancelTracked", access: "public", rateLimitPerMinute: 10, schema: z.object({ token: trackingToken }) },
  ({ token }) => cancelTrackedOrder(token),
);
