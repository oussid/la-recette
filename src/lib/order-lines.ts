import type { I18n } from "@/i18n/translator";
import type { PricedModifier } from "./pricing";

/**
 * The modifier fields order texts need; both priced lines and saved order rows have them.
 * Orders placed before group names were saved have none.
 */
type Modifier = Pick<PricedModifier, "sectionLabel" | "optionName" | "quantity" | "chargedPrice"> & { groupName?: string | null };

/**
 * Who reads a modifier summary. Customers see the titles they answered ("Souhaitez-vous des
 * sauces en plus ?"); staff see the option groups' short names ("Sauces").
 */
export type SummaryAudience = "customer" | "staff";

const headingOf: Record<SummaryAudience, (m: Modifier) => string> = {
  customer: (m) => m.sectionLabel,
  staff: (m) => m.groupName || m.sectionLabel,
};

/** Units across an order's lines (2 burgers + 1 drink = 3). */
export const unitCount = (order: { items: { quantity: number }[] }) => order.items.reduce((n, i) => n + i.quantity, 0);

/** " (+5,00 MAD)" for a paid extra, nothing when it is free. */
export const surcharge = (centimes: number, { money }: I18n) => (centimes > 0 ? ` (+${money(centimes)})` : "");

/**
 * One line per heading: "Sauces en plus : Harissa (+5,00 MAD), Biggy ×2 (+10,00 MAD)".
 * For staff, the picks of every section on the same group share one line ("Sauces : Algérienne, Harissa (+5,00 MAD)").
 */
export function modifierSummary(modifiers: readonly Modifier[], i18n: I18n, audience: SummaryAudience = "customer"): string[] {
  const heading = headingOf[audience];
  const byHeading = new Map<string, string[]>();
  for (const m of modifiers) {
    const picks = byHeading.get(heading(m)) ?? [];
    picks.push(`${m.optionName}${m.quantity > 1 ? ` ×${m.quantity}` : ""}${surcharge(m.chargedPrice, i18n)}`);
    byHeading.set(heading(m), picks);
  }
  return [...byHeading].map(([label, picks]) => i18n.t("common.labelled", { label, value: picks.join(i18n.messages.common.listSeparator) }));
}
