import { describe, expect, it } from "vitest";
import { validate } from "@/i18n/zod";
import { ar, fr } from "./i18n";
import { priceDeal, priceProduct, type PricedLine, type PricingDeal, type PricingProduct } from "../pricing";
import { orderInput } from "../validators/cart";
import { buildOrderMessage, whatsappUrl, type OrderMessage } from "../whatsapp";

const text = (o: OrderMessage) => buildOrderMessage(o);

const water: PricedLine = {
  type: "product",
  refId: "p0",
  name: "Eau 50cl",
  unitPrice: 600,
  originalUnitPrice: 600,
  quantity: 1,
  lineTotal: 600,
  modifiers: [],
  components: [],
};

// Tacos L (+15), 2 included sauces, a paid extra sauce, 2 bacons: 45 + 15 + 5 + 20 = 85 each.
// Section titles are what the customer read; staff read the groups' names.
const tacos: PricedLine = {
  type: "product",
  refId: "p1",
  name: "Tacos Poulet",
  unitPrice: 8500,
  originalUnitPrice: 8500,
  quantity: 2,
  lineTotal: 17000,
  modifiers: [
    { sectionLabel: "Quelle taille ?", groupName: "Taille", optionName: "L", quantity: 1, chargedPrice: 1500 },
    { sectionLabel: "Vos sauces (2 incluses)", groupName: "Sauces", optionName: "Algérienne", quantity: 1, chargedPrice: 0 },
    { sectionLabel: "Vos sauces (2 incluses)", groupName: "Sauces", optionName: "Biggy", quantity: 1, chargedPrice: 0 },
    { sectionLabel: "Souhaitez-vous des sauces en plus ?", groupName: "Sauces", optionName: "Harissa", quantity: 1, chargedPrice: 500 },
    { sectionLabel: "D'autres suppléments ?", groupName: "Suppléments", optionName: "Bacon", quantity: 2, chargedPrice: 2000 },
  ],
  components: [],
};

// Menu at -20 %: tacos 36 + size L (+15) + paid sauce 5 = 56, Orangina 12 → 9; 65 in all (77 without the deal).
const menu: PricedLine = {
  type: "deal",
  refId: "d1",
  name: "Menu Tacos",
  unitPrice: 6500,
  originalUnitPrice: 7700,
  quantity: 1,
  lineTotal: 6500,
  modifiers: [],
  components: [
    {
      productId: "p1",
      name: "Tacos Poulet",
      unitPrice: 5600,
      originalPrice: 6500,
      modifiers: [
        { sectionLabel: "Quelle taille ?", groupName: "Taille", optionName: "L", quantity: 1, chargedPrice: 1500 },
        { sectionLabel: "Souhaitez-vous des sauces en plus ?", groupName: "Sauces", optionName: "Samouraï", quantity: 1, chargedPrice: 500 },
      ],
    },
    { productId: "p2", name: "Orangina", unitPrice: 900, originalPrice: 1200, modifiers: [] },
  ],
};

const base: OrderMessage = {
  number: 1042,
  fulfilment: "delivery",
  customerName: "Sara",
  address: "12 rue Ibn Sina, Maârif",
  notes: null,
  lines: [water],
  subtotal: 600,
  deliveryFee: 0,
  total: 600,
};

describe("buildOrderMessage", () => {
  it("lists every kind of line: plain product, configured product ×2, deal with components, options under their group's name", () => {
    const msg = text({ ...base, lines: [water, tacos, menu], subtotal: 24100, total: 24100, notes: "Sans oignons\nInterphone 3" });
    expect(msg.split("\n")).toEqual([
      "*Commande n°1042*",
      "",
      "*1× Eau 50cl* — 6,00 MAD",
      "*2× Tacos Poulet* — 170,00 MAD (2 × 85,00 MAD)",
      "   Taille : L (+15,00 MAD)",
      "   Sauces : Algérienne, Biggy, Harissa (+5,00 MAD)",
      "   Suppléments : Bacon ×2 (+20,00 MAD)",
      "*1× Menu Tacos* — 65,00 MAD",
      "   • Tacos Poulet",
      "      Taille : L (+15,00 MAD)",
      "      Sauces : Samouraï (+5,00 MAD)",
      "   • Orangina",
      "",
      "*Total : 241,00 MAD*",
      "",
      "*Livraison*",
      "Nom : Sara",
      "Adresse : 12 rue Ibn Sina, Maârif",
      "Remarques : Sans oignons",
      "Interphone 3",
      "Paiement : espèces à la livraison",
    ]);
  });

  it("adds up: each line's total is quantity × unit, and the lines sum to the total", () => {
    for (const l of [water, tacos, menu]) expect(l.lineTotal).toBe(l.unitPrice * l.quantity);
    expect(water.lineTotal + tacos.lineTotal + menu.lineTotal).toBe(24100);
  });

  it("shows the subtotal and delivery fee only when there is a fee", () => {
    expect(text(base)).not.toContain("Sous-total");
    const msg = text({ ...base, deliveryFee: 1000, total: 1600 });
    expect(msg).toContain("Sous-total : 6,00 MAD\nFrais de livraison : 10,00 MAD\n*Total : 16,00 MAD*");
  });

  it("formats pickup: no address, cash at pickup", () => {
    const msg = text({ ...base, fulfilment: "pickup", address: null });
    expect(msg).toContain("*À emporter*");
    expect(msg).not.toContain("Adresse");
    expect(msg).not.toContain("Remarques");
    expect(msg).toContain("Paiement : espèces au retrait");
  });

  it("mentions the order it replaces", () => {
    expect(text({ ...base, number: 1043, replaces: 1042 })).toMatch(/^\*Commande n°1043\*\n_Remplace la commande n°1042_\n/);
  });

  it("stays in French whatever the customer's language: translations are ignored", () => {
    const arabic: PricedLine = {
      ...tacos,
      quantity: 1,
      lineTotal: tacos.unitPrice,
      translations: { ar: { name: "تاكوس دجاج" } },
      modifiers: [
        { ...tacos.modifiers[3]!, translations: { ar: { sectionLabel: "صلصات إضافية؟", groupName: "صلصات", optionName: "هريسة" } } },
      ],
    };
    const msg = text({ ...base, lines: [arabic], deliveryFee: 1000, subtotal: 8500, total: 9500 });
    expect(msg).toContain("*1× Tacos Poulet* — 85,00 MAD\n   Sauces : Harissa (+5,00 MAD)");
    expect(msg).toContain("Sous-total : 85,00 MAD\nFrais de livraison : 10,00 MAD\n*Total : 95,00 MAD*");
    expect(msg).toContain("*Livraison*\nNom : Sara");
    expect(msg).not.toMatch(/[\u0600-\u06FF]/);
  });

  it("groups thousands the Moroccan way", () => {
    expect(text({ ...base, total: 123450 })).toContain("*Total : 1.234,50 MAD*");
  });
});

describe("orderInput", () => {
  const line = { type: "product", productId: "8a1f0f3e-2c5b-4c8e-9f8a-1b2c3d4e5f60", quantity: 1 } as const;
  const valid = { fulfilment: "delivery", customerName: "Sara", address: "Maârif", lines: [line] } as const;

  it("requires an address for delivery only", () => {
    expect(orderInput.safeParse({ ...valid, address: "" }).success).toBe(false);
    expect(orderInput.safeParse({ ...valid, fulfilment: "pickup", address: "" }).success).toBe(true);
  });

  it("rejects an empty cart, in the customer's language", () => {
    const say = (i18n: typeof fr) => {
      const r = validate(orderInput, { ...valid, lines: [] }, i18n);
      return r.success ? null : r.issues[0]?.message;
    };
    expect(say(fr)).toBe("Votre panier est vide");
    expect(say(ar)).toBe("سلتك فارغة");
  });
});

describe("whatsappUrl", () => {
  it("encodes the message into a wa.me link", () => {
    expect(whatsappUrl("212612345678", "*Salut* & à+\nok")).toBe("https://wa.me/212612345678?text=*Salut*%20%26%20%C3%A0%2B%0Aok");
  });
});

describe("buildOrderMessage with the real pricing engine", () => {
  const sauces = [
    { id: "alg", name: "Algérienne", price: 500, isAvailable: true },
    { id: "truffe", name: "Truffe", price: 1500, isAvailable: true },
  ];
  const product: PricingProduct = {
    id: "tacos",
    name: "Tacos",
    basePrice: 4500,
    isAvailable: true,
    sections: [
      { id: "s", label: "Vos sauces", groupName: "Sauces", minSelect: 0, maxSelect: 1, included: true, maxPerOption: 1, options: sauces },
      { id: "e", label: "Sauces en plus", groupName: "Sauces", minSelect: 0, maxSelect: 2, included: false, maxPerOption: 1, options: sauces },
      { id: "x", label: "Suppléments", groupName: "Suppléments", minSelect: 0, maxSelect: 4, included: false, maxPerOption: 3, options: [{ id: "bacon", name: "Bacon", price: 1000, isAvailable: true }] },
    ],
  };
  const drink: PricingProduct = { id: "coca", name: "Coca", basePrice: 1200, isAvailable: true, sections: [] };
  const deal: PricingDeal = {
    id: "menu",
    name: "Menu",
    discountPercent: 20,
    slots: [
      { id: "main", name: "Votre tacos", products: [{ productId: "tacos" }] },
      { id: "drink", name: "Votre boisson", products: [{ productId: "coca" }] },
    ],
  };
  const products = new Map([product, drink].map((p) => [p.id, p]));
  const sel = (sectionId: string, optionId: string, quantity = 1) => ({ sectionId, optionId, quantity });

  it("prints exactly what was charged: included picks free, paid picks priced, deal reduced", () => {
    // Algérienne is included (free), Truffe is an extra sauce (+15), Bacon ×3 = 30.
    const sauces = [sel("s", "alg"), sel("e", "truffe")];
    const p = priceProduct(product, [...sauces, sel("x", "bacon", 3)], fr);
    const d = priceDeal(deal, [{ slotId: "main", productId: "tacos", selections: sauces }, { slotId: "drink", productId: "coca", selections: [] }], products, fr);
    if (!p.ok || !d.ok) throw new Error("fixture should price");

    const lines: PricedLine[] = [
      { type: "product", refId: "tacos", name: "Tacos", unitPrice: p.value.unitPrice, originalUnitPrice: p.value.unitPrice, quantity: 3, lineTotal: p.value.unitPrice * 3, modifiers: p.value.modifiers, components: [] },
      { type: "deal", refId: "menu", name: "Menu", unitPrice: d.value.unitPrice, originalUnitPrice: d.value.originalUnitPrice, quantity: 2, lineTotal: d.value.unitPrice * 2, modifiers: [], components: d.value.components },
    ];
    const total = lines.reduce((s, l) => s + l.lineTotal, 0);
    const msg = buildOrderMessage({ ...base, fulfilment: "pickup", address: null, lines, subtotal: total, total });

    // 45 + 15 (Truffe) + 30 (bacon) = 90 each; menu at -20 %: tacos 36 + 15 (Truffe, full price) + Coca 9 = 60 each.
    expect(msg).toContain(
      [
        "*3× Tacos* — 270,00 MAD (3 × 90,00 MAD)",
        "   Sauces : Algérienne, Truffe (+15,00 MAD)",
        "   Suppléments : Bacon ×3 (+30,00 MAD)",
        "*2× Menu* — 120,00 MAD (2 × 60,00 MAD)",
        "   • Tacos",
        "      Sauces : Algérienne, Truffe (+15,00 MAD)",
        "   • Coca",
        "",
        "*Total : 390,00 MAD*",
      ].join("\n"),
    );
  });
});
