import { SOURCE_LOCALE } from "@/i18n/config";
import { fr } from "@/i18n/messages/fr";
import { createI18n } from "@/i18n/translator";
import { modifierSummary } from "@/lib/order-lines";
import type { Fulfilment } from "@/lib/order-status";
import type { PricedLine, PricedModifier } from "@/lib/pricing";

export type OrderMessage = {
  number: number;
  /** Number of the pending order this one replaces (customer edited and re-sent). */
  replaces?: number | null;
  fulfilment: Fulfilment;
  customerName: string;
  address: string | null;
  notes: string | null;
  /** In the source language: names are read as saved, translations are ignored. */
  lines: PricedLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

/**
 * The message is for the restaurant's staff, so it is always written in the restaurant's
 * language (French, the language menu items are entered in), whatever the customer reads.
 */
const i18n = createI18n(SOURCE_LOCALE, fr);

/** Texts only this message uses. */
const LABELS = {
  order: (number: number) => `Commande n°${number}`,
  replaces: (number: number) => `Remplace la commande n°${number}`,
  name: "Nom",
  address: "Adresse",
  notes: "Remarques",
  payment: "Paiement",
};

const modifierLines = (modifiers: PricedModifier[], indent: string) => modifierSummary(modifiers, i18n, "staff").map((l) => indent + l);

function itemLines(l: PricedLine): string[] {
  const { money } = i18n;
  const price = l.quantity > 1 ? `${money(l.lineTotal)} (${l.quantity} × ${money(l.unitPrice)})` : money(l.lineTotal);
  const out = [`*${l.quantity}× ${l.name}* — ${price}`, ...modifierLines(l.modifiers, "   ")];
  for (const c of l.components) {
    out.push(`   • ${c.name}`, ...modifierLines(c.modifiers, "      "));
  }
  return out;
}

/**
 * The text the customer sends to the restaurant. Built on the server from the same priced lines
 * that are saved, so it matches the dashboard: options are listed under their group's short name
 * ("Sauces : …"), not the question the customer answered.
 * WhatsApp renders *text* as bold and _text_ as italics.
 */
export function buildOrderMessage(o: OrderMessage): string {
  const { t, money, messages } = i18n;
  const field = (label: string, value: string) => t("common.labelled", { label, value });

  const out = [`*${LABELS.order(o.number)}*`];
  if (o.replaces) out.push(`_${LABELS.replaces(o.replaces)}_`);
  out.push("");

  for (const l of o.lines) out.push(...itemLines(l));

  out.push("");
  if (o.deliveryFee > 0) out.push(field(messages.cart.subtotal, money(o.subtotal)), field(messages.cart.deliveryFee, money(o.deliveryFee)));
  out.push(`*${field(messages.cart.total, money(o.total))}*`, "");

  out.push(`*${messages.orders.fulfilment[o.fulfilment]}*`, field(LABELS.name, o.customerName));
  if (o.fulfilment === "delivery" && o.address) out.push(field(LABELS.address, o.address));
  if (o.notes) out.push(field(LABELS.notes, o.notes));
  out.push(field(LABELS.payment, messages.orders.payment[o.fulfilment].toLocaleLowerCase(i18n.locale)));

  return out.join("\n");
}

/** Opens a chat with `phone` (international digits, no +) with `text` typed in the message box. */
export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
