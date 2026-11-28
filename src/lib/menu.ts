import { normalizeSearch } from "./text";

type Schedule = { isActive: boolean; startsAt: Date | null; endsAt: Date | null };

export function isDealLive(d: Schedule, now = new Date()) {
  return d.isActive && (!d.startsAt || d.startsAt <= now) && (!d.endsAt || d.endsAt > now);
}

/** One row of the storefront menu: a product or a deal, display fields only. */
export type MenuItem = {
  key: string;
  name: string;
  description: string | null;
  price: number;
  imagePublicId: string | null;
  href: string;
  isAvailable: boolean;
  isDeal: boolean;
};

export type MenuSection = { id: string; name: string; items: MenuItem[] };

type Base = { id: string; slug: string; name: string; description: string | null; imagePublicId: string | null };
type MenuInput = {
  categories: { slug: string; name: string; products: (Base & { basePrice: number; isAvailable: boolean })[] }[];
  deals: (Base & Schedule & { price: number })[];
};

/** Section anchor for deals. Category anchors are prefixed, so a category slug can never collide with it. */
export const DEALS_SECTION_ID = "offres";

/** Shapes the menu for the storefront: live deals first as "Offres", then each non-empty category. */
export function toMenuSections({ categories, deals }: MenuInput, now = new Date()): MenuSection[] {
  const offers: MenuSection = {
    id: DEALS_SECTION_ID,
    name: "Offres",
    items: deals
      .filter((d) => isDealLive(d, now))
      .map((d) => ({ ...display(d), key: `deal-${d.id}`, price: d.price, href: `/deal/${d.slug}`, isAvailable: true, isDeal: true })),
  };
  const byCategory = categories.map((c) => ({
    id: `c-${c.slug}`,
    name: c.name,
    items: c.products.map((p) => ({
      ...display(p),
      key: `product-${p.id}`,
      price: p.basePrice,
      href: `/product/${p.slug}`,
      isAvailable: p.isAvailable,
      isDeal: false,
    })),
  }));
  return [offers, ...byCategory].filter((s) => s.items.length > 0);
}

const display = ({ name, description, imagePublicId }: Base) => ({ name, description, imagePublicId });

/** Items whose name or description contains every word of the query (accents and case ignored). */
export function searchMenuItems(items: MenuItem[], query: string): MenuItem[] {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return items.filter((item) => {
    const haystack = normalizeSearch(`${item.name} ${item.description ?? ""}`);
    return terms.every((t) => haystack.includes(t));
  });
}
