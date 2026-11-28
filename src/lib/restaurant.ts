import { formatMAD } from "./money";
import type { Fulfilment } from "./order-status";

type Restaurant = {
  name: string;
  tagline: string;
  /** Typical delivery time shown to customers. */
  eta: string;
  /** Flat delivery fee in centimes; delivery zones come later. */
  deliveryFee: number;
};

/** Customer-facing restaurant facts: one source for the storefront and order pricing. */
export const RESTAURANT: Restaurant = {
  name: "La Recette",
  tagline: "Commandez en ligne, on s'occupe du reste.",
  eta: "25–40 min",
  deliveryFee: 0,
};

export const deliveryLabel = (fee = RESTAURANT.deliveryFee) =>
  fee === 0 ? "Livraison gratuite" : `Livraison ${formatMAD(fee)}`;

/** What delivery costs on an order: pickup is free. The server prices orders with it too. */
export const deliveryFeeFor = (fulfilment: Fulfilment) => (fulfilment === "delivery" ? RESTAURANT.deliveryFee : 0);

/** A fee as shown in totals: "Gratuite" when there is none. */
export const formatFee = (fee: number) => (fee === 0 ? "Gratuite" : formatMAD(fee));
