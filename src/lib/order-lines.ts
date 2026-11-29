import type { I18n } from "@/i18n/translator";
import type { PricedModifier } from "./pricing";

/** The modifier fields order texts need; both priced lines and saved order rows have them. */
type Modifier = Pick<PricedModifier, "sectionLabel" | "optionName" | "quantity" | "chargedPrice">;

/** Units across an order's lines (2 burgers + 1 drink = 3). */
export const unitCount = (order: { items: { quantity: number }[] }) => order.items.reduce((n, i) => n + i.quantity, 0);

/** " (+5,00 MAD)" for a paid extra, nothing when it is free. */
export const surcharge = (centimes: number, { money }: I18n) => (centimes > 0 ? ` (+${money(centimes)})` : "");

/** One line per section: "Sauces en plus : Harissa (+5,00 MAD), Biggy ×2 (+10,00 MAD)". */
export function modifierSummary(modifiers: readonly Modifier[], i18n: I18n): string[] {
  const bySection = new Map<string, string[]>();
  for (const m of modifiers) {
    const picks = bySection.get(m.sectionLabel) ?? [];
    picks.push(`${m.optionName}${m.quantity > 1 ? ` ×${m.quantity}` : ""}${surcharge(m.chargedPrice, i18n)}`);
    bySection.set(m.sectionLabel, picks);
  }
  return [...bySection].map(([label, picks]) => i18n.t("common.labelled", { label, value: picks.join(i18n.messages.common.listSeparator) }));
}
