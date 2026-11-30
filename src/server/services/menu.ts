import "server-only";
import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { localize, snapshotTranslations, type Translations } from "@/i18n/content";
import { getLocale } from "@/i18n/server";
import type { PricingDeal, PricingProduct } from "@/lib/pricing";
import { sectionTitle } from "@/lib/section-title";
import { uuid } from "@/lib/validators/common";
import { db } from "@/server/db";
import { category, deal, product } from "@/server/db/schema";
import { MENU_TAG } from "./_helpers";

/** The one query for products with their modifier sections — reused by menu and checkout. */
function queryProducts(where: SQL | undefined) {
  return db.query.product.findMany({
    where,
    with: {
      category: { columns: { isActive: true } },
      sections: {
        orderBy: (t, { asc }) => [asc(t.sortOrder)],
        with: {
          group: {
            columns: { name: true, includedTitle: true, paidTitle: true, translations: true, isActive: true },
            with: { options: { orderBy: (t, { asc }) => [asc(t.sortOrder), asc(t.name)] } },
          },
        },
      },
    },
  });
}

type ProductRow = Awaited<ReturnType<typeof queryProducts>>[number];

/**
 * A product as the menu and checkout read it. Rows carry their `translations`; the storefront
 * getters below return them localized (`Localized<…>`), checkout keeps them for the snapshot.
 */
export type MenuProduct = PricingProduct & {
  description: string | null;
  translations: Translations<"name" | "description">;
  imagePublicId: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
};

export function toMenuProduct(row: ProductRow): MenuProduct {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    translations: row.translations,
    imagePublicId: row.imagePublicId,
    imageWidth: row.imageWidth,
    imageHeight: row.imageHeight,
    basePrice: row.basePrice,
    isAvailable: row.isActive && row.isAvailable && row.category.isActive,
    sections: row.sections
      .filter((s) => s.group.isActive)
      .map((s) => {
        // The customer's title is the section's own or its group's; staff read the group's name.
        const title = sectionTitle(s, s.group);
        return {
          id: s.id,
          label: title.label,
          groupName: s.group.name,
          translations: snapshotTranslations({
            label: { from: title, field: "label" },
            groupName: { from: s.group, field: "name" },
          }),
          minSelect: s.minSelect,
          maxSelect: s.maxSelect,
          included: s.included,
          maxPerOption: s.maxPerOption,
          options: s.group.options.map((o) => ({
            id: o.id,
            name: o.name,
            translations: o.translations,
            price: o.price,
            isAvailable: o.isAvailable,
          })),
        };
      }),
  };
}

const imageCols = { imagePublicId: true, imageWidth: true, imageHeight: true } as const;

/** The storefront menu, in the page's language (the locale is part of the cache key). */
export async function getMenu() {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");
  const locale = await getLocale();

  const [categories, deals] = await Promise.all([
    db.query.category.findMany({
      where: eq(category.isActive, true),
      orderBy: [asc(category.sortOrder), asc(category.name)],
      columns: { id: true, name: true, description: true, translations: true, ...imageCols },
      with: {
        products: {
          where: eq(product.isActive, true),
          orderBy: [asc(product.sortOrder), asc(product.name)],
          columns: {
            id: true,
            name: true,
            description: true,
            translations: true,
            basePrice: true,
            isAvailable: true,
            ...imageCols,
          },
        },
      },
    }),
    db.query.deal.findMany({
      where: eq(deal.isActive, true),
      orderBy: [asc(deal.sortOrder), asc(deal.name)],
      columns: {
        id: true,
        name: true,
        description: true,
        translations: true,
        discountPercent: true,
        isActive: true,
        startsAt: true,
        endsAt: true,
        ...imageCols,
      },
      with: {
        slots: {
          columns: {},
          with: {
            products: {
              columns: {},
              with: {
                product: {
                  columns: { basePrice: true, isActive: true, isAvailable: true },
                  with: { category: { columns: { isActive: true } } },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  return localize({
    categories: categories.filter((c) => c.products.length > 0),
    deals: deals.map(({ slots, ...d }) => ({
      ...d,
      // Base prices of what can be ordered in each slot: the menu shows the deal "from" its cheapest combination.
      slotPrices: slots.map((s) =>
        s.products
          .filter(({ product: p }) => p.isActive && p.isAvailable && p.category.isActive)
          .map(({ product: p }) => p.basePrice),
      ),
    })),
  }, locale);
}

/** Ids come straight from the URL: anything that isn't a uuid can't match a row (and would make Postgres throw). */
const isId = (id: string) => uuid.safeParse(id).success;

/** A product for its page, in the page's language. */
export async function getProductById(id: string) {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");

  if (!isId(id)) return null;
  const [row] = await queryProducts(and(eq(product.id, id), eq(product.isActive, true)));
  return row ? localize(toMenuProduct(row), await getLocale()) : null;
}

export type MenuDeal = PricingDeal & {
  description: string | null;
  translations: Translations<"name" | "description">;
  imagePublicId: string | null;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  products: MenuProduct[];
};

/** A deal for its page, in the page's language. */
export async function getDealById(id: string) {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");

  if (!isId(id)) return null;
  const [row] = await loadDeals(and(eq(deal.id, id), eq(deal.isActive, true)));
  return row ? localize(row, await getLocale()) : null;
}

/** What the item pages and configurators work with. */
export type LocalizedProduct = NonNullable<Awaited<ReturnType<typeof getProductById>>>;
export type LocalizedDeal = NonNullable<Awaited<ReturnType<typeof getDealById>>>;

/** Uncached loaders used for authoritative pricing at checkout. */
export async function loadProductsByIds(ids: string[]): Promise<Map<string, MenuProduct>> {
  if (!ids.length) return new Map();
  const rows = await queryProducts(inArray(product.id, ids));
  return new Map(rows.map((r) => [r.id, toMenuProduct(r)]));
}

export async function loadDeals(where: SQL | undefined): Promise<MenuDeal[]> {
  const rows = await db.query.deal.findMany({
    where,
    with: {
      slots: {
        orderBy: (t, { asc }) => [asc(t.sortOrder)],
        with: { products: true },
      },
    },
  });
  if (!rows.length) return [];

  const productIds = [...new Set(rows.flatMap((d) => d.slots.flatMap((s) => s.products.map((p) => p.productId))))];
  const products = await loadProductsByIds(productIds);

  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    translations: d.translations,
    imagePublicId: d.imagePublicId,
    discountPercent: d.discountPercent,
    isActive: d.isActive,
    startsAt: d.startsAt,
    endsAt: d.endsAt,
    slots: d.slots.map((s) => ({
      id: s.id,
      name: s.name,
      translations: s.translations,
      products: s.products
        .filter((p) => products.has(p.productId))
        .map((p) => ({ productId: p.productId })),
    })),
    products: [...products.values()].filter((p) =>
      d.slots.some((s) => s.products.some((sp) => sp.productId === p.id)),
    ),
  }));
}
