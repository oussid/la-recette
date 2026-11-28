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

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  PREPARING: "En préparation",
  READY: "Prête",
  OUT_FOR_DELIVERY: "En livraison",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

/** Button text for moving an order *to* a status. */
export const STATUS_ACTIONS: Record<OrderStatus, string> = {
  PENDING: "Remettre en attente",
  CONFIRMED: "Confirmer",
  PREPARING: "Lancer la préparation",
  READY: "Marquer prête",
  OUT_FOR_DELIVERY: "Envoyer en livraison",
  COMPLETED: "Terminer",
  CANCELLED: "Annuler",
};

export const FULFILMENT_LABELS: Record<Fulfilment, string> = {
  delivery: "Livraison",
  pickup: "À emporter",
};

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

export function canTransition(from: OrderStatus, to: OrderStatus, fulfilment: Fulfilment) {
  return nextStatuses(from, fulfilment).includes(to);
}

export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["PENDING"];
