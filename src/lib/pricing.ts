/**
 * Pure pricing & configuration rules. Shared by the client (live price preview)
 * and the server (authoritative pricing at checkout) so the logic exists once.
 */

export type PricingOption = { id: string; name: string; price: number; isAvailable: boolean };

export type PricingSection = {
  id: string;
  label: string;
  minSelect: number;
  maxSelect: number;
  freeQuantity: number;
  maxPerOption: number;
  options: PricingOption[];
};

export type PricingProduct = {
  id: string;
  name: string;
  basePrice: number;
  isAvailable: boolean;
  sections: PricingSection[];
};

export type PricingDeal = {
  id: string;
  name: string;
  price: number;
  slots: { id: string; name: string; products: { productId: string; extraPrice: number }[] }[];
};

export type Selection = { sectionId: string; optionId: string; quantity: number };
export type DealChoice = { slotId: string; productId: string; selections: Selection[] };

export type PricedModifier = {
  sectionLabel: string;
  optionName: string;
  quantity: number;
  /** Total charged for this line (0 when covered by the free quantity). */
  chargedPrice: number;
};

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/**
 * `requireComplete: false` skips the "pick at least N" rules (min selections, missing deal
 * slots) so the UI can show a live price while the customer is still choosing.
 * Every other rule still applies; checkout always prices strictly.
 */
export type PricingOptions = { requireComplete?: boolean };

/**
 * Validates selections against a product's sections and prices the modifiers.
 * Within a section the first `freeQuantity` units are free, applied to the
 * cheapest units so the result is independent of click order.
 */
export function priceModifiers(
  product: PricingProduct,
  selections: Selection[],
  { requireComplete = true }: PricingOptions = {},
): Result<{ total: number; modifiers: PricedModifier[] }> {
  const sectionsById = new Map(product.sections.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const bySection = new Map<string, { option: PricingOption; quantity: number }[]>();

  for (const sel of selections) {
    const section = sectionsById.get(sel.sectionId);
    if (!section) return fail(`Option invalide pour ${product.name}`);
    const option = section.options.find((o) => o.id === sel.optionId);
    if (!option) return fail(`Option invalide pour ${product.name}`);
    if (!option.isAvailable) return fail(`${option.name} n'est plus disponible`);
    const key = `${sel.sectionId}:${sel.optionId}`;
    if (seen.has(key)) return fail(`Option en double : ${option.name}`);
    seen.add(key);
    if (!Number.isInteger(sel.quantity) || sel.quantity < 1 || sel.quantity > section.maxPerOption) {
      return fail(`Quantité invalide pour ${option.name}`);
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
    if (requireComplete && count < section.minSelect) return fail(`${section.label} : choisissez-en au moins ${section.minSelect}`);
    if (count > section.maxSelect) return fail(`${section.label} : ${section.maxSelect} au maximum`);

    // Allocate free units to the cheapest picks first.
    let freeLeft = section.freeQuantity;
    const charged = new Map<string, number>();
    for (const { option, quantity } of [...picked].sort((a, b) => a.option.price - b.option.price)) {
      const free = Math.min(freeLeft, quantity);
      freeLeft -= free;
      charged.set(option.id, (quantity - free) * option.price);
    }

    for (const { option, quantity } of picked) {
      const chargedPrice = charged.get(option.id) ?? 0;
      total += chargedPrice;
      modifiers.push({ sectionLabel: section.label, optionName: option.name, quantity, chargedPrice });
    }
  }

  return { ok: true, value: { total, modifiers } };
}

export function priceProduct(product: PricingProduct, selections: Selection[], options?: PricingOptions) {
  if (!product.isAvailable) return fail(`${product.name} n'est plus disponible`);
  const mods = priceModifiers(product, selections, options);
  if (!mods.ok) return mods;
  return {
    ok: true as const,
    value: { unitPrice: product.basePrice + mods.value.total, modifiers: mods.value.modifiers },
  };
}

export type PricedDealComponent = {
  productId: string;
  name: string;
  /** Slot upcharge + paid modifiers for this component. */
  unitPrice: number;
  modifiers: PricedModifier[];
};

/** A fully priced cart line, as quoted to the customer and saved on the order. */
export type PricedLine = {
  type: "product" | "deal";
  refId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  modifiers: PricedModifier[];
  components: PricedDealComponent[];
};

export function priceDeal(
  deal: PricingDeal,
  choices: DealChoice[],
  productsById: Map<string, PricingProduct>,
  options: PricingOptions = {},
): Result<{ unitPrice: number; components: PricedDealComponent[] }> {
  const requireComplete = options.requireComplete ?? true;
  if (requireComplete && choices.length !== deal.slots.length) return fail(`${deal.name} : complétez tous les choix`);
  const choiceBySlot = new Map(choices.map((c) => [c.slotId, c]));
  if (choiceBySlot.size !== choices.length) return fail(`${deal.name} : choix en double`);

  let unitPrice = deal.price;
  const components: PricedDealComponent[] = [];

  for (const slot of deal.slots) {
    const choice = choiceBySlot.get(slot.id);
    if (!choice && !requireComplete) continue;
    if (!choice) return fail(`${deal.name} : « ${slot.name} » est obligatoire`);
    const allowed = slot.products.find((p) => p.productId === choice.productId);
    const product = productsById.get(choice.productId);
    if (!allowed || !product) return fail(`${deal.name} : choix invalide pour « ${slot.name} »`);
    if (!product.isAvailable) return fail(`${product.name} n'est plus disponible`);
    const mods = priceModifiers(product, choice.selections, options);
    if (!mods.ok) return mods;
    const componentPrice = allowed.extraPrice + mods.value.total;
    unitPrice += componentPrice;
    components.push({
      productId: product.id,
      name: product.name,
      unitPrice: componentPrice,
      modifiers: mods.value.modifiers,
    });
  }

  return { ok: true, value: { unitPrice, components } };
}
