import type { I18n } from "@/i18n/translator";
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
  lines: PricedLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

const modifierLines = (modifiers: PricedModifier[], indent: string, i18n: I18n) => modifierSummary(modifiers, i18n).map((l) => indent + l);

function itemLines(l: PricedLine, i18n: I18n): string[] {
  const { money } = i18n;
  const price = l.quantity > 1 ? `${money(l.lineTotal)} (${l.quantity} × ${money(l.unitPrice)})` : money(l.lineTotal);
  const out = [`*${l.quantity}× ${l.name}* — ${price}`, ...modifierLines(l.modifiers, "   ", i18n)];
  for (const c of l.components) {
    out.push(`   • ${c.name}`, ...modifierLines(c.modifiers, "      ", i18n));
  }
  return out;
}

/**
 * The text the customer sends to the restaurant, in the customer's language. Built on the
 * server from the same priced lines that are saved (localized), so it matches the dashboard.
 * WhatsApp renders *text* as bold and _text_ as italics.
 */
export function buildOrderMessage(o: OrderMessage, i18n: I18n): string {
  const { t, money, messages } = i18n;
  const field = (label: string, value: string) => t("common.labelled", { label, value });

  const out = [`*${t("whatsapp.order", { number: o.number })}*`];
  if (o.replaces) out.push(`_${t("whatsapp.replaces", { number: o.replaces })}_`);
  out.push("");

  for (const l of o.lines) out.push(...itemLines(l, i18n));

  out.push("");
  if (o.deliveryFee > 0) out.push(field(messages.cart.subtotal, money(o.subtotal)), field(messages.cart.deliveryFee, money(o.deliveryFee)));
  out.push(`*${field(messages.cart.total, money(o.total))}*`, "");

  out.push(`*${messages.orders.fulfilment[o.fulfilment]}*`, field(messages.whatsapp.name, o.customerName));
  if (o.fulfilment === "delivery" && o.address) out.push(field(messages.whatsapp.address, o.address));
  if (o.notes) out.push(field(messages.whatsapp.notes, o.notes));
  out.push(field(messages.whatsapp.payment, messages.orders.payment[o.fulfilment].toLocaleLowerCase(i18n.locale)));

  return out.join("\n");
}

/** Opens a chat with `phone` (international digits, no +) with `text` typed in the message box. */
export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
