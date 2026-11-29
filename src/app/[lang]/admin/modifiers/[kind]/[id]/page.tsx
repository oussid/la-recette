import { notFound } from "next/navigation";
import { ModifierGroupForm } from "@/components/admin/modifier-group-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { getI18n, pageTitle } from "@/i18n/server";
import { loadForEdit, parseKind, resolveEditId } from "@/server/admin-params";
import { getModifierGroupAdmin } from "@/server/services/modifiers";

export const generateMetadata = pageTitle("modifierGroup");

export default async function ModifierGroupEditPage({ params }: PageProps<"/[lang]/admin/modifiers/[kind]/[id]">) {
  const kind = parseKind((await params).kind);
  const [group, i18n] = await Promise.all([resolveEditId(params).then((id) => loadForEdit(id, getModifierGroupAdmin)), getI18n()]);
  if (group && group.kind !== kind) notFound();
  const { t, messages } = i18n;
  const kindLabel = messages.admin.kinds[kind];
  return (
    <AdminPage
      title={group ? i18n.name(group) : t("admin.modifiers.new")}
      back={{ href: `/admin/modifiers/${kind}`, label: kindLabel }}
      badge={
        <>
          <Badge variant="brand">{kindLabel}</Badge>
          {group && !group.isActive && <Badge>{t("admin.list.hiddenBadge")}</Badge>}
        </>
      }
    >
      <ModifierGroupForm key={group?.updatedAt.toISOString() ?? "new"} kind={kind} group={group} />
    </AdminPage>
  );
}
