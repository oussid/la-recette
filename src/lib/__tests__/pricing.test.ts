import { describe, expect, it } from "vitest";
import { priceDeal, priceProduct, type PricingDeal, type PricingProduct } from "../pricing";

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
    { id: "incl", label: "Sauces (2 included)", minSelect: 0, maxSelect: 2, freeQuantity: 2, maxPerOption: 1, options: sauces },
    { id: "paid", label: "Extra sauces", minSelect: 0, maxSelect: 3, freeQuantity: 0, maxPerOption: 2, options: sauces },
    { id: "size", label: "Size", minSelect: 1, maxSelect: 1, freeQuantity: 0, maxPerOption: 1, options: [
      { id: "m", name: "M", price: 0, isAvailable: true },
      { id: "l", name: "L", price: 1000, isAvailable: true },
    ] },
  ],
};

const sel = (sectionId: string, optionId: string, quantity = 1) => ({ sectionId, optionId, quantity });

describe("priceProduct", () => {
  it("charges base + paid sections; included sauces are free", () => {
    const r = priceProduct(tacos, [sel("incl", "algerienne"), sel("incl", "truffe"), sel("paid", "samourai", 2), sel("size", "l")]);
    expect(r.ok && r.value.unitPrice).toBe(4500 + 0 + 1000 + 1000);
  });

  it("enforces min/max per section", () => {
    expect(priceProduct(tacos, []).ok).toBe(false); // size required
    const tooMany = priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne"), sel("incl", "samourai"), sel("incl", "truffe")]);
    expect(tooMany.ok).toBe(false);
  });

  it("rejects foreign, duplicate, unavailable and over-quantity selections", () => {
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "nope")]).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("ghost", "algerienne")]).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne"), sel("incl", "algerienne")]).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "off")]).ok).toBe(false);
    expect(priceProduct(tacos, [sel("size", "m"), sel("incl", "algerienne", 2)]).ok).toBe(false);
  });

  it("applies free quantity to the cheapest units regardless of order", () => {
    const p: PricingProduct = {
      ...tacos,
      sections: [{ id: "s", label: "Up to 4, 2 free", minSelect: 0, maxSelect: 4, freeQuantity: 2, maxPerOption: 2, options: sauces }],
    };
    const a = priceProduct(p, [sel("s", "truffe"), sel("s", "algerienne"), sel("s", "samourai")]);
    const b = priceProduct(p, [sel("s", "samourai"), sel("s", "algerienne"), sel("s", "truffe")]);
    expect(a.ok && a.value.unitPrice).toBe(4500 + 1500);
    expect(b.ok && b.value.unitPrice).toBe(4500 + 1500);
    const truffe = a.ok ? a.value.modifiers.find((m) => m.optionName === "Truffe") : undefined;
    expect(truffe?.chargedPrice).toBe(1500);
  });

  it("splits free units within one option's quantity", () => {
    const p: PricingProduct = {
      ...tacos,
      sections: [{ id: "s", label: "s", minSelect: 0, maxSelect: 3, freeQuantity: 1, maxPerOption: 3, options: sauces }],
    };
    const r = priceProduct(p, [sel("s", "algerienne", 3)]);
    expect(r.ok && r.value.unitPrice).toBe(4500 + 1000);
  });

  it("rejects unavailable products", () => {
    expect(priceProduct({ ...tacos, isAvailable: false }, [sel("size", "m")]).ok).toBe(false);
  });

  it("previews the price of an incomplete pick when asked to, keeping the other rules", () => {
    const r = priceProduct(tacos, [sel("paid", "truffe")], { requireComplete: false });
    expect(r.ok && r.value.unitPrice).toBe(4500 + 1500);
    expect(priceProduct(tacos, [sel("paid", "truffe")]).ok).toBe(false);
    expect(priceProduct(tacos, [sel("incl", "off")], { requireComplete: false }).ok).toBe(false);
  });
});

describe("priceDeal", () => {
  const drink: PricingProduct = { id: "coke", name: "Coke", basePrice: 1200, isAvailable: true, sections: [] };
  const deal: PricingDeal = {
    id: "menu",
    name: "Menu Tacos",
    price: 6900,
    slots: [
      { id: "main", name: "Main", products: [{ productId: "tacos", extraPrice: 0 }] },
      { id: "drink", name: "Drink", products: [{ productId: "coke", extraPrice: 300 }] },
    ],
  };
  const products = new Map([["tacos", tacos], ["coke", drink]]);

  it("prices fixed deal + upcharges + paid modifiers, ignoring component base prices", () => {
    const r = priceDeal(deal, [
      { slotId: "main", productId: "tacos", selections: [sel("size", "l")] },
      { slotId: "drink", productId: "coke", selections: [] },
    ], products);
    expect(r.ok && r.value.unitPrice).toBe(6900 + 1000 + 300);
  });

  it("rejects missing slots, disallowed products and duplicates", () => {
    expect(priceDeal(deal, [{ slotId: "main", productId: "tacos", selections: [sel("size", "m")] }], products).ok).toBe(false);
    expect(priceDeal(deal, [
      { slotId: "main", productId: "coke", selections: [] },
      { slotId: "drink", productId: "coke", selections: [] },
    ], products).ok).toBe(false);
    expect(priceDeal(deal, [
      { slotId: "main", productId: "tacos", selections: [sel("size", "m")] },
      { slotId: "main", productId: "tacos", selections: [sel("size", "m")] },
    ], products).ok).toBe(false);
  });

  it("previews an incomplete deal when asked to", () => {
    const partial = [{ slotId: "drink", productId: "coke", selections: [] }];
    const r = priceDeal(deal, partial, products, { requireComplete: false });
    expect(r.ok && r.value.unitPrice).toBe(6900 + 300);
    expect(priceDeal(deal, partial, products).ok).toBe(false);
  });
});
