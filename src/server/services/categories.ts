import "server-only";
import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import type { categoryInput } from "@/lib/validators/menu";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { category } from "@/server/db/schema";
import { applyOrder, deleteWithImage, nextSortOrder, saveWithImage } from "./_helpers";

const withProductCount = <T extends { products: unknown[] }>({ products, ...row }: T) => ({ ...row, productCount: products.length });

export async function listCategoriesAdmin() {
  await requireAdmin();
  const rows = await db.query.category.findMany({
    orderBy: [asc(category.sortOrder), asc(category.name)],
    with: { products: { columns: { id: true } } },
  });
  return rows.map(withProductCount);
}

export async function getCategoryAdmin(id: string) {
  await requireAdmin();
  const row = await db.query.category.findFirst({ where: eq(category.id, id), with: { products: { columns: { id: true } } } });
  return row && withProductCount(row);
}

export async function saveCategory(id: string | null, input: z.output<typeof categoryInput>) {
  const { image, ...rest } = input;
  return saveWithImage({
    table: category,
    id,
    image,
    folder: "categories",
    write: async (imageColumns) => {
      const values = { ...rest, ...imageColumns };
      const [row] = id
        ? await db.update(category).set(values).where(eq(category.id, id)).returning({ id: category.id })
        : await db
            .insert(category)
            .values({ ...values, sortOrder: await nextSortOrder(category) })
            .returning({ id: category.id });
      return row;
    },
  });
}

/** Puts the menu's categories in the order of `ids`, which must list every one of them. */
export const reorderCategories = (ids: string[]) => applyOrder(category, ids);

/** Fails with "still used" while products reference the category (FK restrict). */
export const deleteCategory = (id: string) => deleteWithImage(category, id);
