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

export function canTransition(from: OrderStatus, to: OrderStatus, fulfilment: Fulfilment) {
  return nextStatuses(from, fulfilment).includes(to);
}

export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["PENDING"];
