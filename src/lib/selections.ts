import { formatMAD } from "./money";
import type { PricingOption, PricingSection, Selection } from "./pricing";
import { plural } from "./text";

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

/** The rule line under a section title: "Choisissez 2 articles · 1 inclus". */
export function sectionHint({ minSelect: min, maxSelect: max, maxPerOption, freeQuantity, options }: PricingSection): string {
  const capacity = options.length * maxPerOption;
  const rule =
    max === 1
      ? "1 au choix"
      : min === max
        ? `Choisissez ${plural(max, "article")}`
        : min > 0
          ? `Choisissez entre ${min} et ${max} articles`
          : max < capacity
            ? `Jusqu'à ${plural(max, "article")}`
            : "Au choix";
  // Only worth saying when some picks are free and others aren't.
  return freeQuantity > 0 && freeQuantity < max ? `${rule} · ${freeQuantity} inclus` : rule;
}

/** "+6,00 MAD", or nothing when the option is free or the section's free quantity covers every pick. */
export const optionPriceLabel = (section: PricingSection, option: PricingOption) =>
  option.price === 0 || section.freeQuantity >= section.maxSelect ? "" : `+${formatMAD(option.price)}`;

/** Human-readable summary of selections for the cart: ["2× Cheddar", "Algérienne"]. */
export function describeSelections(sections: PricingSection[], selections: Selection[]): string[] {
  return selections.flatMap((s) => {
    const option = sections.find((x) => x.id === s.sectionId)?.options.find((o) => o.id === s.optionId);
    return option ? [`${s.quantity > 1 ? `${s.quantity}× ` : ""}${option.name}`] : [];
  });
}
