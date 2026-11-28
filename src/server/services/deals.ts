import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import type { dealInput } from "@/lib/validators/menu";
import { requireAdmin } from "@/server/auth/session";
import type { Tx } from "@/server/db/client";
import { db } from "@/server/db";
import { deal, dealSlot, dealSlotProduct } from "@/server/db/schema";
import { deleteWithImage, notFoundError, resolveSlug, saveWithImage, syncChildren } from "./_helpers";

type DealOutput = z.output<typeof dealInput>;

export async function listDealsAdmin() {
  await requireAdmin();
  return db.query.deal.findMany({ orderBy: [asc(deal.sortOrder), asc(deal.name)] });
}

export async function getDealAdmin(id: string) {
  await requireAdmin();
  return db.query.deal.findFirst({
    where: eq(deal.id, id),
    with: { slots: { orderBy: [asc(dealSlot.sortOrder)], with: { products: true } } },
  });
}

async function replaceSlotProducts(tx: Tx, slotId: string, products: DealOutput["slots"][number]["products"]) {
  await tx.delete(dealSlotProduct).where(eq(dealSlotProduct.slotId, slotId));
  // De-duplicate: the composite PK would reject repeats anyway.
  const unique = [...new Map(products.map((p) => [p.productId, p])).values()];
  await tx.insert(dealSlotProduct).values(unique.map((p) => ({ ...p, slotId })));
}

export async function saveDeal(id: string | null, input: DealOutput) {
  const { image, slug, slots, ...rest } = input;
  return saveWithImage({
    table: deal,
    id,
    image,
    folder: "deals",
    write: (imageColumns) =>
      db.transaction(async (tx) => {
        const values = { ...rest, slug: resolveSlug(slug, rest.name), ...imageColumns };
        const [row] = id
          ? await tx.update(deal).set(values).where(eq(deal.id, id)).returning({ id: deal.id })
          : await tx.insert(deal).values(values).returning({ id: deal.id });
        if (!row) notFoundError("Offre");

        const existing = await tx.select({ id: dealSlot.id }).from(dealSlot).where(eq(dealSlot.dealId, row.id));

        await syncChildren({
          existingIds: existing.map((e) => e.id),
          items: slots,
          insert: async (items) => {
            for (const { id: _id, products, ...slot } of items) {
              const [created] = await tx
                .insert(dealSlot)
                .values({ ...slot, dealId: row.id })
                .returning({ id: dealSlot.id });
              await replaceSlotProducts(tx, created.id, products);
            }
          },
          update: async ({ id: slotId, products, ...slot }) => {
            await tx.update(dealSlot).set(slot).where(and(eq(dealSlot.id, slotId), eq(dealSlot.dealId, row.id)));
            await replaceSlotProducts(tx, slotId, products);
          },
          remove: (ids) => tx.delete(dealSlot).where(and(inArray(dealSlot.id, ids), eq(dealSlot.dealId, row.id))),
        });
        return row;
      }),
  });
}

export const deleteDeal = (id: string) => deleteWithImage(deal, id);
