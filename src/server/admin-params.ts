import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { MODIFIER_KINDS, type ModifierKind } from "@/lib/modifier-kinds";

/** Resolves an admin `[id]` route param: "new" → null, uuid → id, anything else → 404. */
export async function resolveEditId(params: Promise<{ id: string }>): Promise<string | null> {
  const { id } = await params;
  if (id === "new") return null;
  if (!z.uuid().safeParse(id).success) notFound();
  return id;
}

/** Loads the record for an edit page or 404s; returns null for "new". */
export async function loadForEdit<T>(id: string | null, load: (id: string) => Promise<T | undefined>): Promise<T | null> {
  if (!id) return null;
  const row = await load(id);
  if (!row) notFound();
  return row;
}

export function parseKind(kind: string): ModifierKind {
  if (!(MODIFIER_KINDS as readonly string[]).includes(kind)) notFound();
  return kind as ModifierKind;
}
