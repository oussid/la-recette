import { describe, expect, it } from "vitest";
import { fr } from "./i18n";
import { dealSchedule, DEALS_SECTION_ID, isDealLive, menuItemHref, relatedMenuItems, searchMenuItems, toMenuSections } from "../menu";

const now = new Date("2026-06-01T12:00:00Z");
const product = (key: string, extra: Partial<{ isAvailable: boolean; description: string | null }> = {}) => ({
  id: `id-${key}`,
  name: key.replace("-", " "),
  description: null,
  imagePublicId: null,
  basePrice: 4500,
  isAvailable: true,
  ...extra,
});
const deal = (
  key: string,
  extra: { isActive?: boolean; startsAt?: Date | null; endsAt?: Date | null; slotPrices?: number[][] } = {},
) => ({
  id: `id-${key}`,
  name: key,
  description: null,
  imagePublicId: null,
  discountPercent: 20,
  slotPrices: [[4500], [1500]],
  isActive: true,
  startsAt: null,
  endsAt: null,
  ...extra,
});

describe("isDealLive", () => {
  it("respects the active flag and the schedule window", () => {
    expect(isDealLive(deal("a"), now)).toBe(true);
    expect(isDealLive(deal("a", { isActive: false }), now)).toBe(false);
    expect(isDealLive(deal("a", { startsAt: new Date("2026-07-01") }), now)).toBe(false);
    expect(isDealLive(deal("a", { endsAt: new Date("2026-05-01") }), now)).toBe(false);
  });
});

describe("toMenuSections", () => {
  const categories = [
    { id: "tacos", name: "Tacos", products: [product("tacos-poulet"), product("tacos-boeuf", { isAvailable: false })] },
    { id: "vide", name: "Vide", products: [] },
  ];

  it("puts live deals first and drops empty sections", () => {
    const sections = toMenuSections({ categories, deals: [deal("menu"), deal("old", { endsAt: new Date("2026-01-01") })] }, fr, now);
    expect(sections.map((s) => s.id)).toEqual([DEALS_SECTION_ID, "c-tacos"]);
    expect(sections[0].items.map((i) => i.href)).toEqual(["/deal/id-menu"]);
    expect(sections[0].items[0]).toMatchObject({
      isAvailable: true,
      price: 4800,
      deal: { originalPrice: 6000, percent: 20, from: false },
    });
  });

  it("prices a deal from its cheapest combination when choices vary", () => {
    const [offers] = toMenuSections({ categories, deals: [deal("menu", { slotPrices: [[5000, 4500], [1500, 1000]] })] }, fr, now);
    expect(offers.items[0]).toMatchObject({ price: 4400, deal: { originalPrice: 5500, from: true } });
  });

  it("drops a deal with a slot left with nothing to order", () => {
    const sections = toMenuSections({ categories, deals: [deal("menu", { slotPrices: [[4500], []] })] }, fr, now);
    expect(sections.map((s) => s.id)).toEqual(["c-tacos"]);
  });

  it("omits the deals section when nothing is live", () => {
    expect(toMenuSections({ categories, deals: [] }, fr, now).map((s) => s.id)).toEqual(["c-tacos"]);
  });

  it("keeps a category id from colliding with the deals anchor", () => {
    const sections = toMenuSections({ categories: [{ id: DEALS_SECTION_ID, name: "X", products: [product("x")] }], deals: [deal("d")] }, fr, now);
    expect(new Set(sections.map((s) => s.id)).size).toBe(2);
  });

  it("maps products with their availability and price", () => {
    const [tacos] = toMenuSections({ categories, deals: [] }, fr, now);
    expect(tacos.items.map((i) => [i.href, i.isAvailable, i.price])).toEqual([
      ["/product/id-tacos-poulet", true, 4500],
      ["/product/id-tacos-boeuf", false, 4500],
    ]);
  });
});

describe("searchMenuItems", () => {
  const [section] = toMenuSections(
    {
      categories: [
        {
          id: "desserts",
          name: "Desserts",
          products: [product("creme", { description: "Crème brûlée maison" }), product("tiramisu", { description: "Café, mascarpone" })],
        },
      ],
      deals: [],
    }, fr, now);

  it("ignores accents and case, and needs every word to match", () => {
    expect(searchMenuItems(section.items, "CREME").map((i) => i.key)).toEqual(["product-id-creme"]);
    expect(searchMenuItems(section.items, "brulee maison")).toHaveLength(1);
    expect(searchMenuItems(section.items, "brulee cafe")).toHaveLength(0);
  });

  it("returns nothing for a blank query", () => {
    expect(searchMenuItems(section.items, "   ")).toEqual([]);
  });
});

describe("relatedMenuItems", () => {
  const sections = toMenuSections(
    {
      categories: [
        { id: "a", name: "A", products: [product("a1"), product("a2"), product("a3", { isAvailable: false }), product("a4")] },
        { id: "b", name: "B", products: [product("b1")] },
      ],
      deals: [],
    }, fr, now);

  it("suggests the other orderable items of the same section", () => {
    expect(relatedMenuItems(sections, "product-id-a1").map((i) => i.key)).toEqual(["product-id-a2", "product-id-a4"]);
    expect(relatedMenuItems(sections, "product-id-a1", 1)).toHaveLength(1);
    expect(relatedMenuItems(sections, "product-id-b1")).toEqual([]);
    expect(relatedMenuItems(sections, "product-unknown")).toEqual([]);
  });

  it("links back to the item's row on the menu", () => {
    expect(menuItemHref("product", "id-a1")).toBe("/#product-id-a1");
  });
});

describe("dealSchedule", () => {
  it("places a deal's dates around now", () => {
    expect(dealSchedule({ startsAt: null, endsAt: null }, now)).toBe("always");
    expect(dealSchedule({ startsAt: new Date("2026-07-01"), endsAt: null }, now)).toBe("upcoming");
    expect(dealSchedule({ startsAt: new Date("2026-05-01"), endsAt: new Date("2026-07-01") }, now)).toBe("live");
    expect(dealSchedule({ startsAt: null, endsAt: new Date("2026-05-01") }, now)).toBe("ended");
  });
});
