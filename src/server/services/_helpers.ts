import "server-only";
import { updateTag } from "next/cache";
import { ActionError } from "@/server/actions/define-action";
import { eq, inArray, sql, type SQL } from "drizzle-orm";
import type { ImageInput } from "@/lib/validators/common";
import { resolveImageChange, deleteImage } from "@/server/cloudinary";
import type { ImageFolder } from "@/server/cloudinary-params";
import { db } from "@/server/db";
import { category, deal, modifierGroup, product } from "@/server/db/schema";
import type { VisibilityEntity } from "@/lib/validators/menu";
import { sameIdSet } from "@/lib/order";

export const MENU_TAG = "menu";

/** Call after any catalog mutation so cached menu reads refresh. */
export function invalidateMenu() {
  updateTag(MENU_TAG);
}

export function notFoundError(): never {
  throw ActionError.key("errors.notFound");
}

/**
 * Diff-syncs child rows of a parent: updates rows with a known id, inserts new
 * ones, deletes the rest. Rejects ids that don't belong to this parent so a
 * crafted payload can't hijack another parent's children.
 */
export async function syncChildren<T extends { id?: string }>(opts: {
  existingIds: string[];
  items: T[];
  insert: (items: T[]) => Promise<unknown>;
  update: (item: T & { id: string }) => Promise<unknown>;
  remove: (ids: string[]) => Promise<unknown>;
}) {
  const existing = new Set(opts.existingIds);
  const toInsert: T[] = [];
  const kept = new Set<string>();

  for (const item of opts.items) {
    if (!item.id) {
      toInsert.push(item);
      continue;
    }
    if (!existing.has(item.id)) throw ActionError.key("errors.invalidId");
    kept.add(item.id);
    await opts.update(item as T & { id: string });
  }

  const removed = opts.existingIds.filter((id) => !kept.has(id));
  if (removed.length) await opts.remove(removed);
  if (toInsert.length) await opts.insert(toInsert);
}

type OrderedTable = typeof category | typeof product;

/** The `sort_order` that puts a new row last among the rows in `scope` (all of them by default). */
export async function nextSortOrder(table: OrderedTable, scope?: SQL, tx: Pick<typeof db, "select"> = db) {
  const [row] = await tx
    .select({ next: sql<number>`coalesce(max(${table.sortOrder}), -1) + 1`.mapWith(Number) })
    .from(table)
    .where(scope);
  return row?.next ?? 0;
}

/**
 * Writes `sort_order` = position for the rows in `scope`, in the order of `ids`. The list
 * must name exactly those rows: one missing, extra or repeated means the page is out of
 * date (a row was added or deleted meanwhile), and nothing is written.
 */
export async function applyOrder(table: OrderedTable, ids: string[], scope?: SQL) {
  await db.transaction(async (tx) => {
    const current = await tx.select({ id: table.id }).from(table).where(scope).for("update");
    if (!sameIdSet(ids, current.map((r) => r.id))) throw ActionError.key("errors.listChanged");

    const position = sql.join(
      ids.map((id, i) => sql`when ${id}::uuid then ${i}::integer`),
      sql` `,
    );
    await tx
      .update(table)
      .set({ sortOrder: sql`case ${table.id} ${position} end` })
      .where(inArray(table.id, ids));
  });
  invalidateMenu();
}

const VISIBILITY_TABLES = { category, product, deal, modifier: modifierGroup } as const;

/** Shows a catalog record on the menu, or hides it, without touching the rest of it. */
export async function setIsActive(entity: VisibilityEntity, id: string, isActive: boolean) {
  const table = VISIBILITY_TABLES[entity];
  const [row] = await db.update(table).set({ isActive }).where(eq(table.id, id)).returning({ id: table.id });
  if (!row) notFoundError();
  invalidateMenu();
}

type ImageTable = typeof category | typeof product | typeof deal;
const IMAGE_TABLES: ImageTable[] = [category, product, deal];

/**
 * Removes a Cloudinary asset once no category, product or deal shows it any more: a
 * duplicated product shares its original's image, so deleting one must not blank the other.
 */
export async function deleteImageIfUnused(publicId: string | null | undefined) {
  if (!publicId) return;
  for (const table of IMAGE_TABLES) {
    const [user] = await db.select({ id: table.id }).from(table).where(eq(table.imagePublicId, publicId)).limit(1);
    if (user) return;
  }
  await deleteImage(publicId);
}

/**
 * Shared create/update flow for entities that carry an image:
 * verify upload → write (caller's transaction) → drop the replaced asset → refresh menu cache.
 */
export async function saveWithImage<T>(opts: {
  table: ImageTable;
  id: string | null;
  image: ImageInput;
  folder: ImageFolder;
  write: (imageColumns: ReturnType<typeof resolveImageChange>["columns"]) => Promise<T>;
}): Promise<T> {
  let currentPublicId: string | null = null;
  if (opts.id) {
    const [current] = await db
      .select({ imagePublicId: opts.table.imagePublicId })
      .from(opts.table)
      .where(eq(opts.table.id, opts.id));
    if (!current) notFoundError();
    currentPublicId = current.imagePublicId;
  }
  const image = resolveImageChange(opts.image, opts.folder, currentPublicId);
  const result = await opts.write(image.columns);
  await deleteImageIfUnused(image.replaced);
  invalidateMenu();
  return result;
}

export async function deleteWithImage(table: ImageTable, id: string) {
  const [row] = await db
    .delete(table)
    .where(eq(table.id, id))
    .returning({ imagePublicId: table.imagePublicId });
  if (!row) notFoundError();
  await deleteImageIfUnused(row.imagePublicId);
  invalidateMenu();
}
