import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";
import type { ModifierKind } from "@/lib/modifier-kinds";
import type { modifierGroupInput } from "@/lib/validators/menu";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { modifierGroup, modifierOption, productModifierSection } from "@/server/db/schema";
import { invalidateMenu, notFoundError, syncChildren } from "./_helpers";

const withOptions = {
  options: { orderBy: [asc(modifierOption.sortOrder), asc(modifierOption.name)] },
};

export async function listModifierGroupsAdmin(kind?: ModifierKind) {
  await requireAdmin();
  return db.query.modifierGroup.findMany({
    where: kind ? eq(modifierGroup.kind, kind) : undefined,
    orderBy: [asc(modifierGroup.kind), asc(modifierGroup.sortOrder), asc(modifierGroup.name)],
    with: withOptions,
  });
}

/** The group with its options, and how many product sections offer it (deleting it is blocked while any do). */
export async function getModifierGroupAdmin(id: string) {
  await requireAdmin();
  const [group, usedBy] = await Promise.all([
    db.query.modifierGroup.findFirst({ where: eq(modifierGroup.id, id), with: withOptions }),
    db.$count(productModifierSection, eq(productModifierSection.groupId, id)),
  ]);
  return group && { ...group, usedBy };
}

export async function saveModifierGroup(id: string | null, input: z.output<typeof modifierGroupInput>) {
  const { options, ...group } = input;
  const result = await db.transaction(async (tx) => {
    const [row] = id
      ? await tx.update(modifierGroup).set(group).where(eq(modifierGroup.id, id)).returning({ id: modifierGroup.id })
      : await tx.insert(modifierGroup).values(group).returning({ id: modifierGroup.id });
    if (!row) notFoundError("Groupe");

    const existing = await tx
      .select({ id: modifierOption.id })
      .from(modifierOption)
      .where(eq(modifierOption.groupId, row.id));

    await syncChildren({
      existingIds: existing.map((e) => e.id),
      items: options,
      insert: (items) =>
        tx.insert(modifierOption).values(items.map(({ id: _id, ...o }) => ({ ...o, groupId: row.id }))),
      update: ({ id: optionId, ...o }) =>
        tx.update(modifierOption).set(o).where(and(eq(modifierOption.id, optionId), eq(modifierOption.groupId, row.id))),
      remove: (ids) =>
        tx.delete(modifierOption).where(and(inArray(modifierOption.id, ids), eq(modifierOption.groupId, row.id))),
    });
    return row;
  });
  invalidateMenu();
  return result;
}

/** Fails with "still used" while a product section references the group. */
export async function deleteModifierGroup(id: string) {
  const [row] = await db.delete(modifierGroup).where(eq(modifierGroup.id, id)).returning({ id: modifierGroup.id });
  if (!row) notFoundError("Groupe");
  invalidateMenu();
}
