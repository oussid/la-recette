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

/** Payment is always cash, when the order changes hands. */
export const PAYMENT_LABELS: Record<Fulfilment, string> = {
  delivery: "Espèces à la livraison",
  pickup: "Espèces au retrait",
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

/**
 * Only wa.me orders can go stale: they wait on the customer pressing Send. Orders placed
 * through the bot (they carry a phone) reached the restaurant the moment they were saved.
 */
export const isStalePending = (o: { status: OrderStatus; createdAt: Date; phone?: string | null }, now = Date.now()) =>
  !o.phone && o.status === "PENDING" && now - o.createdAt.getTime() > STALE_PENDING_MS;

/**
 * What the customer reads for each status, on the tracker and in WhatsApp updates: a headline
 * and a line of explanation. `viaBot`: the order reached the restaurant directly, not by a
 * WhatsApp message the customer had to send.
 */
export function statusCopy(status: OrderStatus, fulfilment: Fulfilment, viaBot = false): [title: string, text: string] {
  const pickup = fulfilment === "pickup";
  switch (status) {
    case "PENDING":
      return [
        "En attente de confirmation",
        viaBot
          ? "Le restaurant a reçu votre commande et va la confirmer dans un instant."
          : "Le restaurant confirme votre commande dès réception de votre message WhatsApp.",
      ];
    case "CONFIRMED":
      return ["Commande confirmée", "Le restaurant a bien reçu votre commande."];
    case "PREPARING":
      return ["En cuisine", "Votre commande est en préparation."];
    case "READY":
      return pickup ? ["Prête à retirer", "Votre commande vous attend au restaurant."] : ["Bientôt en route", "Votre commande attend son livreur."];
    case "OUT_FOR_DELIVERY":
      return ["En route", "Votre livreur arrive avec votre commande."];
    case "COMPLETED":
      return [pickup ? "Commande retirée" : "Commande livrée", "Bon appétit !"];
    case "CANCELLED":
      return ["Commande annulée", "Cette commande ne sera pas préparée."];
  }
}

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
