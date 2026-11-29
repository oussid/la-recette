import { formatMAD } from "@/lib/money";
import { modifierSummary } from "@/lib/order-lines";
import { FULFILMENT_LABELS, PAYMENT_LABELS, type Fulfilment } from "@/lib/order-status";
import { formatPhone } from "@/lib/phone";
import type { PricedLine, PricedModifier } from "@/lib/pricing";

export type OrderMessage = {
  number: number;
  /** Number of the pending order this one replaces (customer edited and re-sent). */
  replaces?: number | null;
  fulfilment: Fulfilment;
  customerName: string;
  /** International digits; only for bot orders (in wa.me orders the sender is the customer). */
  phone?: string | null;
  address: string | null;
  notes: string | null;
  lines: PricedLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

const modifierLines = (modifiers: PricedModifier[], indent: string) => modifierSummary(modifiers).map((l) => indent + l);

function itemLines(l: PricedLine): string[] {
  const price = l.quantity > 1 ? `${formatMAD(l.lineTotal)} (${l.quantity} × ${formatMAD(l.unitPrice)})` : formatMAD(l.lineTotal);
  const out = [`*${l.quantity}× ${l.name}* — ${price}`, ...modifierLines(l.modifiers, "   ")];
  for (const c of l.components) {
    out.push(`   • ${c.name}`, ...modifierLines(c.modifiers, "      "));
  }
  return out;
}

/**
 * The text the customer sends to the restaurant. Built on the server from the
 * same priced lines that are saved, so it always matches the dashboard.
 * WhatsApp renders *text* as bold and _text_ as italics.
 */
export function buildOrderMessage(o: OrderMessage): string {
  const out = [`*Commande n°${o.number}*`];
  if (o.replaces) out.push(`_Remplace la commande n°${o.replaces}_`);
  out.push("");

  for (const l of o.lines) out.push(...itemLines(l));

  out.push("");
  if (o.deliveryFee > 0) out.push(`Sous-total : ${formatMAD(o.subtotal)}`, `Frais de livraison : ${formatMAD(o.deliveryFee)}`);
  out.push(`*Total : ${formatMAD(o.total)}*`, "");

  out.push(`*${FULFILMENT_LABELS[o.fulfilment]}*`, `Nom : ${o.customerName}`);
  if (o.phone) out.push(`Tél : ${formatPhone(o.phone)}`);
  if (o.fulfilment === "delivery" && o.address) out.push(`Adresse : ${o.address}`);
  if (o.notes) out.push(`Remarques : ${o.notes}`);
  out.push(`Paiement : ${PAYMENT_LABELS[o.fulfilment].toLowerCase()}`);

  return out.join("\n");
}

/** Opens a chat with `phone` (international digits, no +) with `text` typed in the message box. */
export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
