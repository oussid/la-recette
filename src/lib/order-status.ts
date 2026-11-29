import type { I18n } from "@/i18n/translator";

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FULFILMENT_TYPES = ["delivery", "pickup"] as const;
export type Fulfilment = (typeof FULFILMENT_TYPES)[number];

// Labels (status, "move to" buttons, fulfilment, payment) live in `messages.orders`.

/** The toast once staff moved an order on: "Commande n°1042 : en préparation". */
export const statusMovedMessage = (number: number, to: OrderStatus, { t, messages, locale }: I18n) =>
  t("admin.orders.moved", { number, status: messages.orders.status[to].toLocaleLowerCase(locale) });

/** Orders the kitchen still has to deal with. */
export const ACTIVE_STATUSES: readonly OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"];

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"],
  OUT_FOR_DELIVERY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

/** Statuses an admin may move an order to next. Pickup orders skip delivery. */
export function nextStatuses(status: OrderStatus, fulfilment: Fulfilment): OrderStatus[] {
  return TRANSITIONS[status].filter(
    (s) =>
      !(fulfilment === "pickup" && s === "OUT_FOR_DELIVERY") &&
      !(fulfilment === "delivery" && status === "READY" && s === "COMPLETED"),
  );
}

/**
 * The step that moves an order forward (never cancelling), for the one-tap button of the
 * kitchen queue. Null once the order is finished or cancelled.
 */
export function primaryNextStatus(status: OrderStatus, fulfilment: Fulfilment): OrderStatus | null {
  return nextStatuses(status, fulfilment).find((s) => s !== "CANCELLED") ?? null;
}

export function canTransition(from: OrderStatus, to: OrderStatus, fulfilment: Fulfilment) {
  return nextStatuses(from, fulfilment).includes(to);
}

export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["PENDING"];

/** A pending order this old was most likely never sent on WhatsApp. */
const STALE_PENDING_MS = 60 * 60_000;

export const isStalePending = (o: { status: OrderStatus; createdAt: Date }, now = Date.now()) =>
  o.status === "PENDING" && now - o.createdAt.getTime() > STALE_PENDING_MS;

/** The steps an order goes through, start to finish. */
const FLOWS: Record<Fulfilment, readonly OrderStatus[]> = {
  delivery: ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "COMPLETED"],
  pickup: ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"],
};

export const orderFlow = (fulfilment: Fulfilment) => FLOWS[fulfilment];

/**
 * Where an order stands in its flow: the number of steps and the current one (0-based,
 * -1 once cancelled). A delivery order that is READY still waits for its rider, so it
 * shows as preparing.
 */
export function orderProgress(status: OrderStatus, fulfilment: Fulfilment) {
  const steps = FLOWS[fulfilment];
  const current = steps.indexOf(fulfilment === "delivery" && status === "READY" ? "PREPARING" : status);
  return { steps: steps.length, current };
}
