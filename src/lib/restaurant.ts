import type { I18n } from "@/i18n/translator";
import { closedMessage, DEFAULT_WEEK, storeStatus, type OrderingHours } from "./opening-hours";
import type { Fulfilment } from "./order-status";
import type { StoreSettings } from "./validators/settings";

export type { StoreSettings };

/** The brand: fixed, like the logo, in every language. Everything staff change lives in the settings. */
export const RESTAURANT = { name: "La Recette" } as const;

/** What the restaurant runs on until an admin saves the settings page. */
export const DEFAULT_SETTINGS: StoreSettings = {
  acceptingOrders: true,
  pauseMessage: null,
  whatsappNumber: null,
  deliveryEnabled: true,
  deliveryFee: 0,
  deliveryMinimum: 0,
  deliveryEta: "25–40 min",
  pickupEnabled: true,
  pickupAddress: null,
  hoursEnabled: false,
  openingHours: DEFAULT_WEEK,
  district: "Mimouza",
  city: "Kénitra",
  translations: { ar: { deliveryEta: "25–40 دقيقة", district: "ميموزا", city: "القنيطرة" } },
};

/** What the customer needs to know at the cart and checkout. */
export type FulfilmentSettings = Pick<
  StoreSettings,
  "deliveryEnabled" | "pickupEnabled" | "deliveryFee" | "deliveryMinimum" | "deliveryEta" | "pickupAddress"
>;

/** The ways to get an order the restaurant offers, delivery first. */
export const offeredFulfilments = (s: FulfilmentSettings): Fulfilment[] => [
  ...(s.deliveryEnabled ? (["delivery"] as const) : []),
  ...(s.pickupEnabled ? (["pickup"] as const) : []),
];

/** What delivery costs on an order: pickup is free. The server prices orders with it too. */
export const deliveryFeeFor = (s: FulfilmentSettings, fulfilment: Fulfilment) => (fulfilment === "delivery" ? s.deliveryFee : 0);

/** How much more the cart needs before it can be delivered; 0 once it's enough (or for pickup). */
export const deliveryShortfall = (s: FulfilmentSettings, fulfilment: Fulfilment, subtotal: number) =>
  fulfilment === "delivery" ? Math.max(0, s.deliveryMinimum - subtotal) : 0;

/** A fee as shown in totals: "Gratuite" when there is none. */
export const formatFee = (fee: number, { t, money }: I18n) => (fee === 0 ? t("common.free") : money(fee));

/** Why customers can't order right now (a title and a line to explain), or null when they can. */
export type OrderingBlock = { title: string; message: string };

export function orderingBlock(s: OrderingHours & Pick<StoreSettings, "whatsappNumber">, now: Date, i18n: I18n): OrderingBlock | null {
  const { t } = i18n;
  if (!s.whatsappNumber) return { title: t("store.unavailableTitle"), message: t("store.unavailableMessage") };
  const status = storeStatus(s, now);
  if (status.open) return null;
  return { title: t(status.reason === "paused" ? "store.paused" : "store.closedTitle"), message: closedMessage(status, i18n) };
}
