import "server-only";
import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import type { categoryInput } from "@/lib/validators/menu";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { category } from "@/server/db/schema";
import { deleteWithImage, resolveSlug, saveWithImage } from "./_helpers";

export async function listCategoriesAdmin() {
  await requireAdmin();
  return db.query.category.findMany({ orderBy: [asc(category.sortOrder), asc(category.name)] });
}

export async function getCategoryAdmin(id: string) {
  await requireAdmin();
  return db.query.category.findFirst({ where: eq(category.id, id) });
}

export async function saveCategory(id: string | null, input: z.output<typeof categoryInput>) {
  const { image, slug, ...rest } = input;
  return saveWithImage({
    table: category,
    id,
    image,
    folder: "categories",
    write: async (imageColumns) => {
      const values = { ...rest, slug: resolveSlug(slug, rest.name), ...imageColumns };
      const [row] = id
        ? await db.update(category).set(values).where(eq(category.id, id)).returning({ id: category.id })
        : await db.insert(category).values(values).returning({ id: category.id });
      return row;
    },
  });
}

/** Fails with "still used" while products reference the category (FK restrict). */
export const deleteCategory = (id: string) => deleteWithImage(category, id);
