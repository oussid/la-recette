import { describe, expect, it } from "vitest";
import { DEALS_SECTION_ID, isDealLive, searchMenuItems, toMenuSections } from "../menu";

const now = new Date("2026-06-01T12:00:00Z");
const product = (slug: string, extra: Partial<{ isAvailable: boolean; description: string | null }> = {}) => ({
  id: `id-${slug}`,
  slug,
  name: slug.replace("-", " "),
  description: null,
  imagePublicId: null,
  basePrice: 4500,
  isAvailable: true,
  ...extra,
});
const deal = (slug: string, schedule: { isActive?: boolean; startsAt?: Date | null; endsAt?: Date | null } = {}) => ({
  id: `id-${slug}`,
  slug,
  name: slug,
  description: null,
  imagePublicId: null,
  price: 5900,
  isActive: true,
  startsAt: null,
  endsAt: null,
  ...schedule,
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
    { slug: "tacos", name: "Tacos", products: [product("tacos-poulet"), product("tacos-boeuf", { isAvailable: false })] },
    { slug: "vide", name: "Vide", products: [] },
  ];

  it("puts live deals first and drops empty sections", () => {
    const sections = toMenuSections({ categories, deals: [deal("menu"), deal("old", { endsAt: new Date("2026-01-01") })] }, now);
    expect(sections.map((s) => s.id)).toEqual([DEALS_SECTION_ID, "c-tacos"]);
    expect(sections[0].items.map((i) => i.href)).toEqual(["/deal/menu"]);
    expect(sections[0].items[0]).toMatchObject({ isDeal: true, isAvailable: true, price: 5900 });
  });

  it("omits the deals section when nothing is live", () => {
    expect(toMenuSections({ categories, deals: [] }, now).map((s) => s.id)).toEqual(["c-tacos"]);
  });

  it("keeps a category slug from colliding with the deals anchor", () => {
    const sections = toMenuSections({ categories: [{ slug: DEALS_SECTION_ID, name: "X", products: [product("x")] }], deals: [deal("d")] }, now);
    expect(new Set(sections.map((s) => s.id)).size).toBe(2);
  });

  it("maps products with their availability and price", () => {
    const [tacos] = toMenuSections({ categories, deals: [] }, now);
    expect(tacos.items.map((i) => [i.href, i.isAvailable, i.price])).toEqual([
      ["/product/tacos-poulet", true, 4500],
      ["/product/tacos-boeuf", false, 4500],
    ]);
  });
});

describe("searchMenuItems", () => {
  const [section] = toMenuSections(
    {
      categories: [
        {
          slug: "desserts",
          name: "Desserts",
          products: [product("creme", { description: "Crème brûlée maison" }), product("tiramisu", { description: "Café, mascarpone" })],
        },
      ],
      deals: [],
    },
    now,
  );

  it("ignores accents and case, and needs every word to match", () => {
    expect(searchMenuItems(section.items, "CREME").map((i) => i.key)).toEqual(["product-id-creme"]);
    expect(searchMenuItems(section.items, "brulee maison")).toHaveLength(1);
    expect(searchMenuItems(section.items, "brulee cafe")).toHaveLength(0);
  });

  it("returns nothing for a blank query", () => {
    expect(searchMenuItems(section.items, "   ")).toEqual([]);
  });
});
