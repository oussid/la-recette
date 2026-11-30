/**
 * Pure pricing & configuration rules. Shared by the client (live price preview)
 * and the server (authoritative pricing at checkout) so the logic exists once.
 */

import { snapshotTranslations, type Translations } from "@/i18n/content";
import type { I18n } from "@/i18n/translator";

/** Staff-entered names can carry other languages; priced lines keep them so orders can be shown in any. */
type Translated<F extends string> = { translations?: Translations<F> | null };

export type PricingOption = { id: string; name: string; price: number; isAvailable: boolean } & Translated<"name">;

export type PricingSection = {
  id: string;
  /** The title the customer reads. */
  label: string;
  /** The option group's name, as staff call it ("Sauces"). */
  groupName: string;
  minSelect: number;
  maxSelect: number;
  /** Picks are free (part of the product) rather than charged at each option's price. */
  included: boolean;
  maxPerOption: number;
  options: PricingOption[];
} & Translated<"label" | "groupName">;

export type PricingProduct = {
  id: string;
  name: string;
  basePrice: number;
  isAvailable: boolean;
  sections: PricingSection[];
} & Translated<"name">;

export type PricingDeal = {
  id: string;
  name: string;
  /** Reduction applied to the base price of every product picked in the deal. */
  discountPercent: number;
  slots: ({ id: string; name: string; products: { productId: string }[] } & Translated<"name">)[];
} & Translated<"name">;

export type Selection = { sectionId: string; optionId: string; quantity: number };
export type DealChoice = { slotId: string; productId: string; selections: Selection[] };

export type PricedModifier = {
  /** The title the customer read. */
  sectionLabel: string;
  /** The option group's name, for staff. */
  groupName: string;
  optionName: string;
  quantity: number;
  /** Total charged for this line (0 when covered by the free quantity). */
  chargedPrice: number;
} & Translated<"sectionLabel" | "groupName" | "optionName">;

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/**
 * `requireComplete: false` skips the "pick at least N" rules (min selections, missing deal
 * slots) so the UI can show a live price while the customer is still choosing.
 * Every other rule still applies; checkout always prices strictly.
 */
export type PricingOptions = { requireComplete?: boolean };

/** The translations of an entity's `name`, as a priced line snapshots them. */
export const nameTranslations = (e: Translated<string>) => snapshotTranslations({ name: { from: e, field: "name" } });

/** Rule violations, in the customer's language, naming the item in it too. */
const failure = ({ t, name }: I18n) => ({
  invalidOption: (p: PricingProduct) => fail(t("pricing.invalidOption", { item: name(p) })),
  unavailable: (e: PricingProduct | PricingOption) => fail(t("pricing.unavailable", { item: name(e) })),
  duplicateOption: (o: PricingOption) => fail(t("pricing.duplicateOption", { option: name(o) })),
  invalidQuantity: (o: PricingOption) => fail(t("pricing.invalidQuantity", { option: name(o) })),
  sectionMin: (s: PricingSection) => fail(t("pricing.sectionMin", { section: name(s, "label"), min: s.minSelect })),
  sectionMax: (s: PricingSection) => fail(t("pricing.sectionMax", { section: name(s, "label"), max: s.maxSelect })),
  dealIncomplete: (d: PricingDeal) => fail(t("pricing.dealIncomplete", { deal: name(d) })),
  dealDuplicate: (d: PricingDeal) => fail(t("pricing.dealDuplicate", { deal: name(d) })),
  slotRequired: (d: PricingDeal, slot: PricingDeal["slots"][number]) => fail(t("pricing.slotRequired", { deal: name(d), slot: name(slot) })),
  slotInvalid: (d: PricingDeal, slot: PricingDeal["slots"][number]) => fail(t("pricing.slotInvalid", { deal: name(d), slot: name(slot) })),
});

/**
 * Validates selections against a product's sections and prices the modifiers.
 * Picks in an included section are free; in any other section each unit costs its option's price.
 */
export function priceModifiers(
  product: PricingProduct,
  selections: Selection[],
  i18n: I18n,
  { requireComplete = true }: PricingOptions = {},
): Result<{ total: number; modifiers: PricedModifier[] }> {
  const failed = failure(i18n);
  const sectionsById = new Map(product.sections.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const bySection = new Map<string, { option: PricingOption; quantity: number }[]>();

  for (const sel of selections) {
    const section = sectionsById.get(sel.sectionId);
    if (!section) return failed.invalidOption(product);
    const option = section.options.find((o) => o.id === sel.optionId);
    if (!option) return failed.invalidOption(product);
    if (!option.isAvailable) return failed.unavailable(option);
    const key = `${sel.sectionId}:${sel.optionId}`;
    if (seen.has(key)) return failed.duplicateOption(option);
    seen.add(key);
    if (!Number.isInteger(sel.quantity) || sel.quantity < 1 || sel.quantity > section.maxPerOption) {
      return failed.invalidQuantity(option);
    }
    const list = bySection.get(section.id) ?? [];
    list.push({ option, quantity: sel.quantity });
    bySection.set(section.id, list);
  }

  let total = 0;
  const modifiers: PricedModifier[] = [];

  for (const section of product.sections) {
    const picked = bySection.get(section.id) ?? [];
    const count = picked.reduce((n, p) => n + p.quantity, 0);
    if (requireComplete && count < section.minSelect) return failed.sectionMin(section);
    if (count > section.maxSelect) return failed.sectionMax(section);

    for (const { option, quantity } of picked) {
      const chargedPrice = section.included ? 0 : quantity * option.price;
      total += chargedPrice;
      modifiers.push({
        sectionLabel: section.label,
        groupName: section.groupName,
        optionName: option.name,
        quantity,
        chargedPrice,
        translations: snapshotTranslations({
          sectionLabel: { from: section, field: "label" },
          groupName: { from: section, field: "groupName" },
          optionName: { from: option, field: "name" },
        }),
      });
    }
  }

  return { ok: true, value: { total, modifiers } };
}

export function priceProduct(product: PricingProduct, selections: Selection[], i18n: I18n, options?: PricingOptions) {
  if (!product.isAvailable) return failure(i18n).unavailable(product);
  const mods = priceModifiers(product, selections, i18n, options);
  if (!mods.ok) return mods;
  return {
    ok: true as const,
    value: { unitPrice: product.basePrice + mods.value.total, modifiers: mods.value.modifiers },
  };
}

export type PricedDealComponent = {
  productId: string;
  name: string;
  /** Reduced base price + paid modifiers (charged in full). */
  unitPrice: number;
  /** What the same choice costs outside the deal. */
  originalPrice: number;
  modifiers: PricedModifier[];
} & Translated<"name">;

/** A fully priced cart line, as quoted to the customer and saved on the order. */
export type PricedLine = {
  type: "product" | "deal";
  refId: string;
  name: string;
  unitPrice: number;
  /** The unit price without the deal's reduction (equals `unitPrice` for a product). Display only, not saved. */
  originalUnitPrice: number;
  quantity: number;
  lineTotal: number;
  modifiers: PricedModifier[];
  components: PricedDealComponent[];
} & Translated<"name">;

export function priceDeal(
  deal: PricingDeal,
  choices: DealChoice[],
  productsById: Map<string, PricingProduct>,
  i18n: I18n,
  options: PricingOptions = {},
): Result<{ unitPrice: number; originalUnitPrice: number; components: PricedDealComponent[] }> {
  const failed = failure(i18n);
  const requireComplete = options.requireComplete ?? true;
  if (requireComplete && choices.length !== deal.slots.length) return failed.dealIncomplete(deal);
  const choiceBySlot = new Map(choices.map((c) => [c.slotId, c]));
  if (choiceBySlot.size !== choices.length) return failed.dealDuplicate(deal);

  let unitPrice = 0;
  let originalUnitPrice = 0;
  const components: PricedDealComponent[] = [];

  for (const slot of deal.slots) {
    const choice = choiceBySlot.get(slot.id);
    if (!choice && !requireComplete) continue;
    if (!choice) return failed.slotRequired(deal, slot);
    const allowed = slot.products.some((p) => p.productId === choice.productId);
    const product = productsById.get(choice.productId);
    if (!allowed || !product) return failed.slotInvalid(deal, slot);
    if (!product.isAvailable) return failed.unavailable(product);
    const mods = priceModifiers(product, choice.selections, i18n, options);
    if (!mods.ok) return mods;
    const component = {
      productId: product.id,
      name: product.name,
      translations: nameTranslations(product),
      unitPrice: discountedPrice(product.basePrice, deal.discountPercent) + mods.value.total,
      originalPrice: product.basePrice + mods.value.total,
      modifiers: mods.value.modifiers,
    };
    unitPrice += component.unitPrice;
    originalUnitPrice += component.originalPrice;
    components.push(component);
  }

  return { ok: true, value: { unitPrice, originalUnitPrice, components } };
}

/* ---------------------------------------------------------------- Deal reductions */

export const DEAL_DISCOUNT_MIN = 1;
export const DEAL_DISCOUNT_MAX = 90;
/** One-click reductions offered to the admin. */
export const DEAL_DISCOUNT_PRESETS = [10, 15, 20, 25, 30, 40, 50] as const;

/**
 * A product's price inside a deal: `percent` off, rounded down to the whole MAD.
 * Rounding each product (not the total) keeps the prices shown on each choice adding
 * up to the deal's price, and never gives the customer less than the advertised reduction.
 */
export function discountedPrice(base: number, percent: number): number {
  return Math.floor((base * (100 - percent)) / 10_000) * 100;
}

export type PricePair = { original: number; price: number };

export type DealPriceRange = {
  /** Cheapest product in every slot. */
  min: PricePair;
  /** Dearest product in every slot. */
  max: PricePair;
  /** Every combination costs the same: no "from" needed. */
  fixed: boolean;
};

/** Base prices of the products that can be ordered in each of the deal's slots, for `dealPriceRange`. */
export function dealSlotPrices(deal: PricingDeal, productsById: ReadonlyMap<string, PricingProduct>): number[][] {
  return deal.slots.map((slot) =>
    slot.products.flatMap(({ productId }) => {
      const product = productsById.get(productId);
      return product?.isAvailable ? [product.basePrice] : [];
    }),
  );
}

/**
 * What a deal costs before extras, from its cheapest to its dearest combination.
 * `slots` holds the base prices of each slot's orderable products; null when a slot
 * has none (the deal can't be ordered).
 */
export function dealPriceRange(percent: number, slots: readonly (readonly number[])[]): DealPriceRange | null {
  if (!slots.length || slots.some((prices) => !prices.length)) return null;
  const pair = (pick: (prices: readonly number[]) => number): PricePair =>
    slots.reduce<PricePair>(
      (sum, prices) => {
        const base = pick(prices);
        return { original: sum.original + base, price: sum.price + discountedPrice(base, percent) };
      },
      { original: 0, price: 0 },
    );
  const min = pair((p) => Math.min(...p));
  const max = pair((p) => Math.max(...p));
  return { min, max, fixed: min.price === max.price && min.original === max.original };
}
