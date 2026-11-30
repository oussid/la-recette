import "server-only";
import { and, asc, eq, gt, inArray, sql } from "drizzle-orm";
import type { z } from "zod";
import { CONTENT_LOCALES, SOURCE_LOCALE, type Locale } from "@/i18n/config";
import { i18nFor } from "@/i18n/server";
import type { productInput } from "@/lib/validators/menu";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { product, productModifierSection } from "@/server/db/schema";
import { applyOrder, deleteWithImage, invalidateMenu, nextSortOrder, notFoundError, saveWithImage, syncChildren } from "./_helpers";

export async function listProductsAdmin() {
  await requireAdmin();
  return db.query.product.findMany({
    orderBy: [asc(product.sortOrder), asc(product.name)],
    with: {
      category: { columns: { name: true, translations: true, isActive: true } },
      sections: { columns: { id: true } },
    },
  });
}

export async function getProductAdmin(id: string) {
  await requireAdmin();
  return db.query.product.findFirst({
    where: eq(product.id, id),
    with: { sections: { orderBy: [asc(productModifierSection.sortOrder)] } },
  });
}

export async function saveProduct(id: string | null, input: z.output<typeof productInput>) {
  const { image, sections, ...rest } = input;
  return saveWithImage({
    table: product,
    id,
    image,
    folder: "products",
    write: (imageColumns) =>
      db.transaction(async (tx) => {
        // A new product, or one moved to another category, goes last in its category.
        const [current] = id ? await tx.select({ categoryId: product.categoryId }).from(product).where(eq(product.id, id)) : [];
        const values = {
          ...rest,
          ...imageColumns,
          ...(current?.categoryId !== rest.categoryId && {
            sortOrder: await nextSortOrder(product, eq(product.categoryId, rest.categoryId), tx),
          }),
        };
        const [row] = id
          ? await tx.update(product).set(values).where(eq(product.id, id)).returning({ id: product.id })
          : await tx.insert(product).values(values).returning({ id: product.id });
        if (!row) notFoundError();

        const existing = await tx
          .select({ id: productModifierSection.id })
          .from(productModifierSection)
          .where(eq(productModifierSection.productId, row.id));

        // Sections are diff-synced (not replaced) so ids in customers' carts stay valid.
        const scoped = (sectionId: string) =>
          and(eq(productModifierSection.id, sectionId), eq(productModifierSection.productId, row.id));
        await syncChildren({
          existingIds: existing.map((e) => e.id),
          items: sections,
          insert: (items) =>
            tx.insert(productModifierSection).values(items.map(({ id: _id, ...s }) => ({ ...s, productId: row.id }))),
          update: ({ id: sectionId, ...s }) => tx.update(productModifierSection).set(s).where(scoped(sectionId)),
          remove: (ids) =>
            tx
              .delete(productModifierSection)
              .where(and(inArray(productModifierSection.id, ids), eq(productModifierSection.productId, row.id))),
        });
        return row;
      }),
  });
}

export async function setProductAvailability(id: string, isAvailable: boolean) {
  const [row] = await db.update(product).set({ isAvailable }).where(eq(product.id, id)).returning({ id: product.id });
  if (!row) notFoundError();
  invalidateMenu();
}

/** Puts one category's products in the order of `ids`, which must list every one of them. */
export const reorderProducts = (categoryId: string, ids: string[]) => applyOrder(product, ids, eq(product.categoryId, categoryId));

const copyName = (name: string, locale: Locale) => i18nFor(locale).t("admin.products.copyName", { name });

/**
 * Copies a product, with its option sections, into the same category right after the
 * original. The copy is hidden from the menu and named "… (copie)" until it's edited. It
 * shares the original's image, which stays on Cloudinary while either one uses it.
 */
export async function duplicateProduct(id: string) {
  const row = await db.transaction(async (tx) => {
    const source = await tx.query.product.findFirst({
      where: eq(product.id, id),
      with: { sections: { orderBy: [asc(productModifierSection.sortOrder)] } },
    });
    if (!source) notFoundError();
    const { id: _id, createdAt: _c, updatedAt: _u, sections, translations, ...fields } = source;

    // Make room right after the original.
    await tx
      .update(product)
      .set({ sortOrder: sql`${product.sortOrder} + 1` })
      .where(and(eq(product.categoryId, source.categoryId), gt(product.sortOrder, source.sortOrder)));

    const [copy] = await tx
      .insert(product)
      .values({
        ...fields,
        name: copyName(source.name, SOURCE_LOCALE),
        translations: Object.fromEntries(
          CONTENT_LOCALES.flatMap((locale) => {
            const texts = translations[locale];
            if (!texts) return [];
            return [[locale, { ...texts, ...(texts.name && { name: copyName(texts.name, locale) }) }]];
          }),
        ),
        isActive: false,
        sortOrder: source.sortOrder + 1,
      })
      .returning({ id: product.id });

    if (sections.length) {
      await tx
        .insert(productModifierSection)
        .values(sections.map(({ id: _sid, productId: _pid, ...section }) => ({ ...section, productId: copy!.id })));
    }
    return copy!;
  });
  invalidateMenu();
  return row;
}

export const deleteProduct = (id: string) => deleteWithImage(product, id);
