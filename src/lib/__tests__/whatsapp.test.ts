import { describe, expect, it } from "vitest";
import { priceDeal, priceProduct, type PricedLine, type PricingDeal, type PricingProduct } from "../pricing";
import { orderInput } from "../validators/cart";
import { buildOrderMessage, whatsappUrl, type OrderMessage } from "../whatsapp";

const text = buildOrderMessage;

const water: PricedLine = {
  type: "product",
  refId: "p0",
  name: "Eau 50cl",
  unitPrice: 600,
  quantity: 1,
  lineTotal: 600,
  modifiers: [],
  components: [],
};

// Tacos L (+15), 2 included sauces, a paid extra sauce, 2 bacons: 45 + 15 + 5 + 20 = 85 each.
const tacos: PricedLine = {
  type: "product",
  refId: "p1",
  name: "Tacos Poulet",
  unitPrice: 8500,
  quantity: 2,
  lineTotal: 17000,
  modifiers: [
    { sectionLabel: "Taille", optionName: "L", quantity: 1, chargedPrice: 1500 },
    { sectionLabel: "Vos sauces (2 incluses)", optionName: "Algérienne", quantity: 1, chargedPrice: 0 },
    { sectionLabel: "Vos sauces (2 incluses)", optionName: "Biggy", quantity: 1, chargedPrice: 0 },
    { sectionLabel: "Sauces en plus", optionName: "Harissa", quantity: 1, chargedPrice: 500 },
    { sectionLabel: "Suppléments", optionName: "Bacon", quantity: 2, chargedPrice: 2000 },
  ],
  components: [],
};

// Menu 59 + tacos size L (+15) + drink upcharge 3 + paid sauce 5 = 82.
const menu: PricedLine = {
  type: "deal",
  refId: "d1",
  name: "Menu Tacos",
  unitPrice: 8200,
  quantity: 1,
  lineTotal: 8200,
  modifiers: [],
  components: [
    {
      productId: "p1",
      name: "Tacos Poulet",
      unitPrice: 2000,
      modifiers: [
        { sectionLabel: "Taille", optionName: "L", quantity: 1, chargedPrice: 1500 },
        { sectionLabel: "Sauces en plus", optionName: "Samouraï", quantity: 1, chargedPrice: 500 },
      ],
    },
    { productId: "p2", name: "Orangina", unitPrice: 300, modifiers: [] },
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
  it("lists every kind of line: plain product, configured product ×2, deal with components", () => {
    const msg = text({ ...base, lines: [water, tacos, menu], subtotal: 25800, total: 25800, notes: "Sans oignons\nInterphone 3" });
    expect(msg.split("\n")).toEqual([
      "*Commande n°1042*",
      "",
      "*1× Eau 50cl* — 6,00 MAD",
      "*2× Tacos Poulet* — 170,00 MAD (2 × 85,00 MAD)",
      "   Taille : L (+15,00 MAD)",
      "   Vos sauces (2 incluses) : Algérienne, Biggy",
      "   Sauces en plus : Harissa (+5,00 MAD)",
      "   Suppléments : Bacon ×2 (+20,00 MAD)",
      "*1× Menu Tacos* — 82,00 MAD",
      "   • Tacos Poulet",
      "      Taille : L (+15,00 MAD)",
      "      Sauces en plus : Samouraï (+5,00 MAD)",
      "   • Orangina (+3,00 MAD)",
      "",
      "*Total : 258,00 MAD*",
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
    expect(water.lineTotal + tacos.lineTotal + menu.lineTotal).toBe(25800);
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

  it("rejects an empty cart, in French", () => {
    const r = orderInput.safeParse({ ...valid, lines: [] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Votre panier est vide");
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
      { id: "s", label: "Vos sauces", minSelect: 0, maxSelect: 1, included: true, maxPerOption: 1, options: sauces },
      { id: "e", label: "Sauces en plus", minSelect: 0, maxSelect: 2, included: false, maxPerOption: 1, options: sauces },
      { id: "x", label: "Suppléments", minSelect: 0, maxSelect: 4, included: false, maxPerOption: 3, options: [{ id: "bacon", name: "Bacon", price: 1000, isAvailable: true }] },
    ],
  };
  const drink: PricingProduct = { id: "coca", name: "Coca", basePrice: 1200, isAvailable: true, sections: [] };
  const deal: PricingDeal = {
    id: "menu",
    name: "Menu",
    price: 5900,
    slots: [
      { id: "main", name: "Votre tacos", products: [{ productId: "tacos", extraPrice: 0 }] },
      { id: "drink", name: "Votre boisson", products: [{ productId: "coca", extraPrice: 300 }] },
    ],
  };
  const products = new Map([product, drink].map((p) => [p.id, p]));
  const sel = (sectionId: string, optionId: string, quantity = 1) => ({ sectionId, optionId, quantity });

  it("prints exactly what was charged: included picks free, paid picks and deal upcharges priced", () => {
    // Algérienne is included (free), Truffe is an extra sauce (+15), Bacon ×3 = 30.
    const sauces = [sel("s", "alg"), sel("e", "truffe")];
    const p = priceProduct(product, [...sauces, sel("x", "bacon", 3)]);
    const d = priceDeal(deal, [{ slotId: "main", productId: "tacos", selections: sauces }, { slotId: "drink", productId: "coca", selections: [] }], products);
    if (!p.ok || !d.ok) throw new Error("fixture should price");

    const lines: PricedLine[] = [
      { type: "product", refId: "tacos", name: "Tacos", unitPrice: p.value.unitPrice, quantity: 3, lineTotal: p.value.unitPrice * 3, modifiers: p.value.modifiers, components: [] },
      { type: "deal", refId: "menu", name: "Menu", unitPrice: d.value.unitPrice, quantity: 2, lineTotal: d.value.unitPrice * 2, modifiers: [], components: d.value.components },
    ];
    const total = lines.reduce((s, l) => s + l.lineTotal, 0);
    const msg = buildOrderMessage({ ...base, fulfilment: "pickup", address: null, lines, subtotal: total, total });

    // 45 + 15 (Truffe) + 30 (bacon) = 90 each; menu 59 + 15 (Truffe) + 3 (Coca upcharge) = 77 each.
    expect(msg).toContain(
      [
        "*3× Tacos* — 270,00 MAD (3 × 90,00 MAD)",
        "   Vos sauces : Algérienne",
        "   Sauces en plus : Truffe (+15,00 MAD)",
        "   Suppléments : Bacon ×3 (+30,00 MAD)",
        "*2× Menu* — 154,00 MAD (2 × 77,00 MAD)",
        "   • Tacos",
        "      Vos sauces : Algérienne",
        "      Sauces en plus : Truffe (+15,00 MAD)",
        "   • Coca (+3,00 MAD)",
        "",
        "*Total : 424,00 MAD*",
      ].join("\n"),
    );
  });
});
