import "server-only";
import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { PricingDeal, PricingProduct } from "@/lib/pricing";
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
            columns: { isActive: true },
            with: { options: { orderBy: (t, { asc }) => [asc(t.sortOrder), asc(t.name)] } },
          },
        },
      },
    },
  });
}

type ProductRow = Awaited<ReturnType<typeof queryProducts>>[number];

export type MenuProduct = PricingProduct & {
  slug: string;
  description: string | null;
  imagePublicId: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
};

export function toMenuProduct(row: ProductRow): MenuProduct {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imagePublicId: row.imagePublicId,
    imageWidth: row.imageWidth,
    imageHeight: row.imageHeight,
    basePrice: row.basePrice,
    isAvailable: row.isActive && row.isAvailable && row.category.isActive,
    sections: row.sections
      .filter((s) => s.group.isActive)
      .map((s) => ({
        id: s.id,
        label: s.label,
        minSelect: s.minSelect,
        maxSelect: s.maxSelect,
        included: s.included,
        maxPerOption: s.maxPerOption,
        options: s.group.options.map((o) => ({
          id: o.id,
          name: o.name,
          price: o.price,
          isAvailable: o.isAvailable,
        })),
      })),
  };
}

const imageCols = { imagePublicId: true, imageWidth: true, imageHeight: true } as const;

export async function getMenu() {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");

  const [categories, deals] = await Promise.all([
    db.query.category.findMany({
      where: eq(category.isActive, true),
      orderBy: [asc(category.sortOrder), asc(category.name)],
      columns: { id: true, name: true, slug: true, description: true, ...imageCols },
      with: {
        products: {
          where: eq(product.isActive, true),
          orderBy: [asc(product.sortOrder), asc(product.name)],
          columns: {
            id: true,
            name: true,
            slug: true,
            description: true,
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
        slug: true,
        description: true,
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

  return {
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
  };
}

export async function getProductBySlug(slug: string): Promise<MenuProduct | null> {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");

  const [row] = await queryProducts(and(eq(product.slug, slug), eq(product.isActive, true)));
  return row ? toMenuProduct(row) : null;
}

export type MenuDeal = PricingDeal & {
  slug: string;
  description: string | null;
  imagePublicId: string | null;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  products: MenuProduct[];
};

export async function getDealBySlug(slug: string): Promise<MenuDeal | null> {
  "use cache";
  cacheTag(MENU_TAG);
  cacheLife("hours");

  const [row] = await loadDeals(and(eq(deal.slug, slug), eq(deal.isActive, true)));
  return row ?? null;
}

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
    slug: d.slug,
    description: d.description,
    imagePublicId: d.imagePublicId,
    discountPercent: d.discountPercent,
    isActive: d.isActive,
    startsAt: d.startsAt,
    endsAt: d.endsAt,
    slots: d.slots.map((s) => ({
      id: s.id,
      name: s.name,
      products: s.products
        .filter((p) => products.has(p.productId))
        .map((p) => ({ productId: p.productId })),
    })),
    products: [...products.values()].filter((p) =>
      d.slots.some((s) => s.products.some((sp) => sp.productId === p.id)),
    ),
  }));
}
