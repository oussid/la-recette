import { formatMAD } from "./money";
import type { PricedModifier } from "./pricing";

/** The modifier fields order texts need; both priced lines and saved order rows have them. */
type Modifier = Pick<PricedModifier, "sectionLabel" | "optionName" | "quantity" | "chargedPrice">;

/** " (+5,00 MAD)" for a paid extra, nothing when it is free. */
export const surcharge = (centimes: number) => (centimes > 0 ? ` (+${formatMAD(centimes)})` : "");

/** One line per section: "Sauces en plus : Harissa (+5,00 MAD), Biggy ×2 (+10,00 MAD)". */
export function modifierSummary(modifiers: readonly Modifier[]): string[] {
  const bySection = new Map<string, string[]>();
  for (const m of modifiers) {
    const picks = bySection.get(m.sectionLabel) ?? [];
    picks.push(`${m.optionName}${m.quantity > 1 ? ` ×${m.quantity}` : ""}${surcharge(m.chargedPrice)}`);
    bySection.set(m.sectionLabel, picks);
  }
  return [...bySection].map(([label, picks]) => `${label} : ${picks.join(", ")}`);
}

/** A deal component's price is its slot upcharge plus its paid modifiers: this is the upcharge alone. */
export const componentUpcharge = (c: { unitPrice: number; modifiers: readonly Modifier[] }) =>
  c.unitPrice - c.modifiers.reduce((sum, m) => sum + m.chargedPrice, 0);
