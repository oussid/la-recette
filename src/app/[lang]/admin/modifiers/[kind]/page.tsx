import { ModifierGroupList } from "@/components/admin/modifier-group-list";
import { ModifierKindTabs } from "@/components/admin/modifier-kind-tabs";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { localize } from "@/i18n/content";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { MODIFIER_KINDS, type ModifierKind } from "@/lib/modifier-kinds";
import { parseKind } from "@/server/admin-params";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";

export const generateMetadata = pageTitle("modifiers");

export default async function ModifierGroupsPage({ params }: PageProps<"/[lang]/admin/modifiers/[kind]">) {
  const kind = parseKind((await params).kind);
  const [all, { t, locale }] = await Promise.all([listModifierGroupsAdmin(), getI18n()]);
  const counts = Object.fromEntries(MODIFIER_KINDS.map((k) => [k, all.filter((g) => g.kind === k).length])) as Record<ModifierKind, number>;
  const groups = localize(all.filter((g) => g.kind === kind), locale);

  return (
    <AdminPage
      title={t("admin.modifiers.title")}
      description={t("admin.modifiers.description")}
      actions={
        <Button asChild>
          <Link href={`/admin/modifiers/${kind}/new`}>
            <PlusIcon />
            {t("admin.modifiers.new")}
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
