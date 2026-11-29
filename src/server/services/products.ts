import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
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

export const deleteProduct = (id: string) => deleteWithImage(product, id);
