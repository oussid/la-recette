import { AdminList } from "@/components/admin/admin-list";
import { formatMAD } from "@/lib/money";
import { MODIFIER_KIND_LABELS } from "@/lib/modifier-kinds";
import { parseKind } from "@/server/admin-params";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";

export default async function ModifierGroupsPage({ params }: PageProps<"/admin/modifiers/[kind]">) {
  const kind = parseKind((await params).kind);
  const groups = await listModifierGroupsAdmin(kind);
  return (
    <AdminList
      title={MODIFIER_KIND_LABELS[kind]}
      baseHref={`/admin/modifiers/${kind}`}
      rows={groups.map((g) => ({
        id: g.id,
        title: g.name,
        subtitle: g.options.map((o) => `${o.name} ${formatMAD(o.price)}`).join(" · "),
        muted: !g.isActive,
      }))}
    />
  );
}
