import { notFound } from "next/navigation";
import { ModifierGroupForm } from "@/components/admin/modifier-group-form";
import { MODIFIER_KIND_LABELS } from "@/lib/modifier-kinds";
import { loadForEdit, parseKind, resolveEditId } from "@/server/admin-params";
import { getModifierGroupAdmin } from "@/server/services/modifiers";

export default async function ModifierGroupEditPage({ params }: PageProps<"/admin/modifiers/[kind]/[id]">) {
  const kind = parseKind((await params).kind);
  const group = await loadForEdit(await resolveEditId(params), getModifierGroupAdmin);
  if (group && group.kind !== kind) notFound();
  return (
    <div className="space-y-3">
      <h1>{group ? "Modifier le groupe" : "Nouveau groupe"} · {MODIFIER_KIND_LABELS[kind]}</h1>
      <ModifierGroupForm kind={kind} group={group} />
    </div>
  );
}
