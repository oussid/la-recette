import { describe, expect, it } from "vitest";
import { fr } from "./i18n";
import { dealPriceRange, discountedPrice, priceDeal, priceProduct, type PricingDeal, type PricingProduct } from "../pricing";

const sauces = [
  { id: "algerienne", name: "Algérienne", price: 500, isAvailable: true },
  { id: "samourai", name: "Samouraï", price: 500, isAvailable: true },
  { id: "truffe", name: "Truffe", price: 1500, isAvailable: true },
  { id: "off", name: "Off", price: 500, isAvailable: false },
];

const tacos: PricingProduct = {
  id: "tacos",
  name: "Tacos",
  basePrice: 4500,
  isAvailable: true,
  sections: [
    { id: "incl", label: "Sauces (2 included)", groupName: "Sauces", minSelect: 0, maxSelect: 2, included: true, maxPerOption: 1, options: sauces },
    { id: "paid", label: "Extra sauces", groupName: "Sauces", minSelect: 0, maxSelect: 3, included: false, maxPerOption: 2, options: sauces },
    { id: "size", label: "Size", groupName: "Taille", minSelect: 1, maxSelect: 1, included: false, maxPerOption: 1, options: [
      { id: "m", name: "M", price: 0, isAvailable: true },
      { id: "l", name: "L", price: 1000, isAvailable: true },
    ] },
  ],
};

const sel = (sectionId: string, optionId: string, quantity = 1) => ({ sectionId, optionId, quantity });

describe("priceProduct", () => {
  it("charges base + paid sections; included sauces are free", () => {
    const r = priceProduct(tacos, [sel("incl", "algerienne"), sel("incl", "truffe"), sel("paid", "samourai", 2), sel("size", "l")], fr);
    expect(r.ok && r.value.unitPrice).toBe(4500 + 0 + 1000 + 1000);
  });

  it("enforces min/max per section", () => {
    expect(priceProduct(tacos, [], fr).ok).toBe(false); // size required
    const tooMany = priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne"), sel("incl", "samourai"), sel("incl", "truffe")], fr);
    expect(tooMany.ok).toBe(false);
  });

  it("rejects foreign, duplicate, unavailable and over-quantity selections", () => {
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "nope")], fr).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("ghost", "algerienne")], fr).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne"), sel("incl", "algerienne")], fr).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "off")], fr).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne", 2)], fr).ok).toBe(false);
  });

  it("charges nothing for any pick of an included section, however pricey the option", () => {
    const r = priceProduct(tacos, [sel("size", "m"), sel("incl", "truffe"), sel("incl", "samourai")], fr);
    expect(r.ok && r.value.unitPrice).toBe(4500);
    expect(r.ok && r.value.modifiers.every((m) => m.chargedPrice === 0)).toBe(true);
  });

  it("charges each unit of a paid section at its option's price", () => {
    const r = priceProduct(tacos, [sel("size", "m"), sel("paid", "algerienne", 2), sel("paid", "truffe")], fr);
    expect(r.ok && r.value.unitPrice).toBe(4500 + 2 * 500 + 1500);
    const algerienne = r.ok ? r.value.modifiers.find((m) => m.optionName === "Algérienne") : undefined;
    expect(algerienne?.chargedPrice).toBe(1000);
  });

  it("snapshots both the customer's title and the group's name, with their translations", () => {
    const translated: PricingProduct = {
      ...tacos,
      sections: [{ ...tacos.sections[1]!, translations: { ar: { label: "صلصات إضافية؟", groupName: "صلصات" } } }, tacos.sections[2]!],
    };
    const r = priceProduct(translated, [sel("size", "m"), sel("paid", "truffe")], fr);
    expect(r.ok && r.value.modifiers[0]).toMatchObject({
      sectionLabel: "Extra sauces",
      groupName: "Sauces",
      optionName: "Truffe",
      translations: { ar: { sectionLabel: "صلصات إضافية؟", groupName: "صلصات" } },
    });
    expect(r.ok && r.value.modifiers[1]).toMatchObject({ sectionLabel: "Size", groupName: "Taille" });
  });

  it("rejects unavailable products", () => {
    expect(priceProduct({ ...tacos, isAvailable: false }, [sel("size", "m")], fr).ok).toBe(false);
  });

  it("previews the price of an incomplete pick when asked to, keeping the other rules", () => {
    const r = priceProduct(tacos, [sel("paid", "truffe")], fr, { requireComplete: false });
    expect(r.ok && r.value.unitPrice).toBe(4500 + 1500);
    expect(priceProduct(tacos, [sel("paid", "truffe")], fr).ok).toBe(false);
    expect(priceProduct(tacos, [sel("incl", "off")], fr, { requireComplete: false }).ok).toBe(false);
  });
});

describe("discountedPrice", () => {
  it("takes the percentage off and rounds down to the whole MAD", () => {
    expect(discountedPrice(4500, 20)).toBe(3600);
    expect(discountedPrice(4500, 15)).toBe(3800); // 38,25 → 38
    expect(discountedPrice(1250, 10)).toBe(1100); // 11,25 → 11
    expect(discountedPrice(0, 50)).toBe(0);
  });
});

describe("dealPriceRange", () => {
  it("spans the cheapest to the dearest combination", () => {
    expect(dealPriceRange(20, [[5000, 4500], [1500, 1000]])).toEqual({
      min: { original: 5500, price: 4400 },
      max: { original: 6500, price: 5200 },
      fixed: false,
    });
  });

  it("is fixed when every slot has one price", () => {
    expect(dealPriceRange(10, [[4500, 4500], [1200]])?.fixed).toBe(true);
  });

  it("is null when a slot has nothing to order", () => {
    expect(dealPriceRange(10, [[4500], []])).toBeNull();
    expect(dealPriceRange(10, [])).toBeNull();
  });
});

describe("priceDeal", () => {
  const drink: PricingProduct = { id: "coke", name: "Coke", basePrice: 1200, isAvailable: true, sections: [] };
  const deal: PricingDeal = {
    id: "menu",
    name: "Menu Tacos",
    discountPercent: 20,
    slots: [
      { id: "main", name: "Main", products: [{ productId: "tacos" }] },
      { id: "drink", name: "Drink", products: [{ productId: "coke" }] },
    ],
  };
  const products = new Map([["tacos", tacos], ["coke", drink]]);

  it("reduces each product's base price; paid modifiers stay full price", () => {
    const r = priceDeal(deal, [
      { slotId: "main", productId: "tacos", selections: [sel("size", "l")] },
      { slotId: "drink", productId: "coke", selections: [] },
    ], products, fr);
    if (!r.ok) throw new Error(r.error);
    // Tacos 45 → 36, + size L 10; Coke 12 → 9,60 → 9.
    expect(r.value.components.map((c) => [c.unitPrice, c.originalPrice])).toEqual([[3600 + 1000, 4500 + 1000], [900, 1200]]);
    expect(r.value.unitPrice).toBe(5500);
    expect(r.value.originalUnitPrice).toBe(6700);
  });

  it("rejects missing slots, disallowed products and duplicates", () => {
    expect(priceDeal(deal, [{ slotId: "main", productId: "tacos", selections: [sel("size", "m")] }], products, fr).ok).toBe(false);
    expect(priceDeal(deal, [
      { slotId: "main", productId: "coke", selections: [] },
      { slotId: "drink", productId: "coke", selections: [] },
    ], products, fr).ok).toBe(false);
    expect(priceDeal(deal, [
      { slotId: "main", productId: "tacos", selections: [sel("size", "m")] },
      { slotId: "main", productId: "tacos", selections: [sel("size", "m")] },
    ], products, fr).ok).toBe(false);
  });

  it("previews an incomplete deal when asked to", () => {
    const partial = [{ slotId: "drink", productId: "coke", selections: [] }];
    const r = priceDeal(deal, partial, products, fr, { requireComplete: false });
    expect(r.ok && [r.value.unitPrice, r.value.originalUnitPrice]).toEqual([900, 1200]);
    expect(priceDeal(deal, partial, products, fr).ok).toBe(false);
  });
});
