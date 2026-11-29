import type { I18n } from "@/i18n/translator";
import { dealPriceRange } from "./pricing";
import { normalizeSearch } from "./text";

type Schedule = { isActive: boolean; startsAt: Date | null; endsAt: Date | null };

export function isDealLive(d: Schedule, now = new Date()) {
  const schedule = dealSchedule(d, now);
  return d.isActive && (schedule === "always" || schedule === "live");
}

/** Where a deal's dates put it, ignoring whether it is switched on: "always" when it has none. */
export type DealSchedule = "always" | "upcoming" | "live" | "ended";

export function dealSchedule(d: Pick<Schedule, "startsAt" | "endsAt">, now = new Date()): DealSchedule {
  if (!d.startsAt && !d.endsAt) return "always";
  if (d.startsAt && d.startsAt > now) return "upcoming";
  if (d.endsAt && d.endsAt <= now) return "ended";
  return "live";
}

/** "Du 1 déc. au 31 déc.", "À partir du 1 déc.", "Jusqu'au 31 déc.", or null without dates. */
export function scheduleRange({ startsAt, endsAt }: Pick<Schedule, "startsAt" | "endsAt">, { t, shortDate }: I18n): string | null {
  if (startsAt && endsAt) return t("admin.deals.between", { start: shortDate(startsAt), end: shortDate(endsAt) });
  if (startsAt) return t("admin.deals.after", { start: shortDate(startsAt) });
  if (endsAt) return t("admin.deals.until", { end: shortDate(endsAt) });
  return null;
}

/** How a deal's price reads: a reduction off `originalPrice`, "from" when choices vary it. */
export type DealPricing = { originalPrice: number; percent: number; from: boolean };

/** One row of the storefront menu: a product or a deal, display fields only. */
export type MenuItem = {
  key: string;
  name: string;
  description: string | null;
  /** For a deal, its cheapest combination after the reduction. */
  price: number;
  imagePublicId: string | null;
  href: string;
  isAvailable: boolean;
  /** Set for deals only. */
  deal: DealPricing | null;
};

export type MenuSection = { id: string; name: string; items: MenuItem[] };

type Base = { id: string; name: string; description: string | null; imagePublicId: string | null };
type MenuInput = {
  categories: { id: string; name: string; products: (Base & { basePrice: number; isAvailable: boolean })[] }[];
  deals: (Base & Schedule & { discountPercent: number; slotPrices: number[][] })[];
};

/** Stable key of a menu row, also its anchor on the menu page ("/#product-…"). */
export const menuItemKey = (type: "product" | "deal", id: string) => `${type}-${id}`;

/** Where an item page goes back to: the menu, scrolled to that item's row. */
export const menuItemHref = (type: "product" | "deal", id: string) => `/#${menuItemKey(type, id)}`;

/** Section anchor for deals. Category anchors are prefixed, so a category can never collide with it. */
export const DEALS_SECTION_ID = "offres";

/** Shapes the (localized) menu for the storefront: live deals first as "Offres", then each non-empty category. */
export function toMenuSections({ categories, deals }: MenuInput, { t }: I18n, now = new Date()): MenuSection[] {
  const offers: MenuSection = {
    id: DEALS_SECTION_ID,
    name: t("menu.deals"),
    items: deals.flatMap((d) => {
      const range = isDealLive(d, now) && dealPriceRange(d.discountPercent, d.slotPrices);
      // A deal with a slot left with nothing to order can't be ordered at all.
      if (!range) return [];
      return [
        {
          ...display(d),
          key: menuItemKey("deal", d.id),
          price: range.min.price,
          href: `/deal/${d.id}`,
          isAvailable: true,
          deal: { originalPrice: range.min.original, percent: d.discountPercent, from: !range.fixed },
        },
      ];
    }),
  };
  const byCategory = categories.map((c) => ({
    id: `c-${c.id}`,
    name: c.name,
    items: c.products.map((p) => ({
      ...display(p),
      key: menuItemKey("product", p.id),
      price: p.basePrice,
      href: `/product/${p.id}`,
      isAvailable: p.isAvailable,
      deal: null,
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

/** Other orderable items from the section holding `key`: the item page's suggestions. */
export function relatedMenuItems(sections: MenuSection[], key: string, limit = 10): MenuItem[] {
  const section = sections.find((s) => s.items.some((i) => i.key === key));
  return (section?.items ?? []).filter((i) => i.key !== key && i.isAvailable).slice(0, limit);
}
