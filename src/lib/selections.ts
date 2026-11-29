import type { I18n } from "@/i18n/translator";
import type { PricedLine, PricingOption, PricingSection, Selection } from "./pricing";

/**
 * Pure helpers for choosing modifier options: what a section's control looks like,
 * how picks change, and how they read back. Pricing rules stay in `pricing.ts`.
 */

/** Units picked in a section (quantities summed). */
export const sectionCount = (selections: Selection[], sectionId: string) =>
  selections.reduce((n, s) => (s.sectionId === sectionId ? n + s.quantity : n), 0);

export const optionQuantity = (selections: Selection[], sectionId: string, optionId: string) =>
  selections.find((s) => s.sectionId === sectionId && s.optionId === optionId)?.quantity ?? 0;

/** The section's "pick at least N" rule is satisfied. */
export const isSectionMet = (section: PricingSection, selections: Selection[]) =>
  sectionCount(selections, section.id) >= section.minSelect;

/** First section still short of its minimum: where the customer needs to look next. */
export const firstUnmetSection = (sections: PricingSection[], selections: Selection[]) =>
  sections.find((s) => !isSectionMet(s, selections));

/** The section can't take another unit. */
export const isSectionFull = (section: PricingSection, selections: Selection[]) =>
  sectionCount(selections, section.id) >= section.maxSelect;

export type OptionControl = "radio" | "checkbox" | "stepper";

/** One-of-many → radio; an option that can be taken several times → stepper; otherwise checkbox. */
export function optionControl(section: PricingSection): OptionControl {
  if (section.maxPerOption > 1) return "stepper";
  return section.maxSelect === 1 ? "radio" : "checkbox";
}

/**
 * Sets one option's quantity (0 removes it). In a one-of-many section the new pick
 * replaces the previous one; other picks keep their order.
 */
export function setOptionQuantity(
  selections: Selection[],
  section: PricingSection,
  optionId: string,
  quantity: number,
): Selection[] {
  const replaces = section.maxSelect === 1;
  const rest = selections.filter((s) => s.sectionId !== section.id || (!replaces && s.optionId !== optionId));
  return quantity > 0 ? [...rest, { sectionId: section.id, optionId, quantity }] : rest;
}

/** The rule line under a section title: "Choisissez 2 articles". */
export function sectionHint(
  { minSelect: min, maxSelect: max, maxPerOption, options }: Pick<PricingSection, "minSelect" | "maxSelect" | "maxPerOption" | "options">,
  { t }: I18n,
): string {
  const capacity = options.length * maxPerOption;
  if (max === 1) return t("item.pickOne");
  if (min === max) return t("item.pickExactly", { count: max });
  if (min > 0) return t("item.pickBetween", { min, max });
  return max < capacity ? t("item.pickUpTo", { count: max }) : t("item.pickAny");
}

/** "+6,00 MAD", or nothing when the option is free or the section is included. */
export const optionPriceLabel = (section: Pick<PricingSection, "included">, option: Pick<PricingOption, "price">, { money }: I18n) =>
  option.price === 0 || section.included ? "" : `+${money(option.price)}`;

/** "2× Cheddar", or just "Algérienne" for one. */
const pick = (quantity: number, name: string) => `${quantity > 1 ? `${quantity}× ` : ""}${name}`;

/** A deal's product with the extras picked for it: "Burger (2× Cheddar, Algérienne)". */
export const withExtras = (name: string, extras: string[], { messages }: I18n) =>
  extras.length ? `${name} (${extras.join(messages.common.listSeparator)})` : name;

/** Human-readable summary of selections for the cart: ["2× Cheddar", "Algérienne"]. */
export function describeSelections(sections: PricingSection[], selections: Selection[]): string[] {
  return selections.flatMap((s) => {
    const option = sections.find((x) => x.id === s.sectionId)?.options.find((o) => o.id === s.optionId);
    return option ? [pick(s.quantity, option.name)] : [];
  });
}

/** The same summary read off a (localized) priced line: a product's picks, or a deal's products with theirs. */
export function describeLine(line: Pick<PricedLine, "modifiers" | "components">, i18n: I18n): string[] {
  const picks = (modifiers: PricedLine["modifiers"]) => modifiers.map((m) => pick(m.quantity, m.optionName));
  if (line.components.length) return line.components.map((c) => withExtras(c.name, picks(c.modifiers), i18n));
  return picks(line.modifiers);
}
