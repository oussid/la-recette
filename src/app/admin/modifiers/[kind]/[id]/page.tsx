import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModifierGroupForm } from "@/components/admin/modifier-group-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { MODIFIER_KIND_LABELS } from "@/lib/modifier-kinds";
import { loadForEdit, parseKind, resolveEditId } from "@/server/admin-params";
import { getModifierGroupAdmin } from "@/server/services/modifiers";

export const metadata: Metadata = { title: "Groupe d'options" };

export default async function ModifierGroupEditPage({ params }: PageProps<"/admin/modifiers/[kind]/[id]">) {
  const kind = parseKind((await params).kind);
  const group = await loadForEdit(await resolveEditId(params), getModifierGroupAdmin);
  if (group && group.kind !== kind) notFound();
  return (
    <AdminPage
      title={group?.name ?? "Nouveau groupe"}
      back={{ href: `/admin/modifiers/${kind}`, label: MODIFIER_KIND_LABELS[kind] }}
      badge={
        <>
          <Badge variant="brand">{MODIFIER_KIND_LABELS[kind]}</Badge>
          {group && !group.isActive && <Badge>Masqué</Badge>}
        </>
      }
    >
      <ModifierGroupForm key={group?.updatedAt.toISOString() ?? "new"} kind={kind} group={group} />
    </AdminPage>
  );
}
