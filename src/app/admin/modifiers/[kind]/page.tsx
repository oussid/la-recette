import type { Metadata } from "next";
import Link from "next/link";
import { ModifierGroupList } from "@/components/admin/modifier-group-list";
import { ModifierKindTabs } from "@/components/admin/modifier-kind-tabs";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MODIFIER_KINDS, type ModifierKind } from "@/lib/modifier-kinds";
import { parseKind } from "@/server/admin-params";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";

export const metadata: Metadata = { title: "Options" };

export default async function ModifierGroupsPage({ params }: PageProps<"/admin/modifiers/[kind]">) {
  const kind = parseKind((await params).kind);
  const all = await listModifierGroupsAdmin();
  const counts = Object.fromEntries(MODIFIER_KINDS.map((k) => [k, all.filter((g) => g.kind === k).length])) as Record<ModifierKind, number>;
  const groups = all.filter((g) => g.kind === kind);

  return (
    <AdminPage
      title="Options et suppléments"
      description="Les choix proposés sur les produits. Un groupe se branche sur un produit depuis sa fiche."
      actions={
        <Button asChild>
          <Link href={`/admin/modifiers/${kind}/new`}>
            <PlusIcon />
            Nouveau groupe
          </Link>
        </Button>
      }
    >
      <ModifierKindTabs current={kind} counts={counts} />
      <ModifierGroupList
        kind={kind}
        groups={groups.map((g) => ({
          id: g.id,
          name: g.name,
          isActive: g.isActive,
          options: g.options.map((o) => ({ name: o.name, isAvailable: o.isAvailable })),
        }))}
      />
    </AdminPage>
  );
}
