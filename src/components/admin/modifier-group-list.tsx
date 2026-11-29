"use client";

import { useState } from "react";
import { OptionsIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/client";
import type { ModifierKind } from "@/lib/modifier-kinds";
import { EntityList, EntityRow, metaLine } from "./list/entity-row";
import { ListEmpty, NoResults } from "./list/list-empty";
import { FilterChips, ListToolbar, SearchField } from "./list/list-toolbar";
import { VisibilitySwitch } from "./list/quick-toggles";
import { matchesVisibility, useListQuery, visibilityChips, type VisibilityFilter } from "./list/use-list-query";

export type ModifierGroupListItem = {
  id: string;
  name: string;
  isActive: boolean;
  options: { name: string; isAvailable: boolean }[];
};

const SEARCH_FROM = 8;

/** The option groups of one kind: their options at a glance, and a visibility switch. */
export function ModifierGroupList({ kind, groups }: { kind: ModifierKind; groups: ModifierGroupListItem[] }) {
  const i18n = useI18n();
  const { t, messages } = i18n;
  const search = useListQuery();
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");
  const kindLabel = messages.admin.kinds[kind].toLowerCase();

  if (!groups.length) {
    return (
      <ListEmpty
        icon={<OptionsIcon />}
        title={t("admin.modifiers.empty", { kind: kindLabel })}
        createHref={`/admin/modifiers/${kind}/new`}
        createLabel={t("admin.modifiers.create")}
      >
        {t("admin.modifiers.emptyHint")}
      </ListEmpty>
    );
  }

  const shown = groups.filter((g) => matchesVisibility(visibility, g.isActive) && search.matches(g.name, ...g.options.map((o) => o.name)));
  const hasHidden = groups.some((g) => !g.isActive);

  return (
    <div className="space-y-5">
      {(groups.length >= SEARCH_FROM || hasHidden) && (
        <ListToolbar>
          {groups.length >= SEARCH_FROM && <SearchField value={search.query} onChange={search.setQuery} placeholder={t("admin.modifiers.search")} />}
          {hasHidden && (
            <FilterChips label={t("admin.list.filterVisibility")} value={visibility} onChange={setVisibility} chips={visibilityChips(groups, i18n)} />
          )}
        </ListToolbar>
      )}
      {shown.length === 0 ? (
        <NoResults
          onReset={() => {
            search.setQuery("");
            setVisibility("all");
          }}
        />
      ) : (
        <EntityList>
          {shown.map((g) => {
            const unavailable = g.options.filter((o) => !o.isAvailable).length;
            return (
              <EntityRow
                key={g.id}
                href={`/admin/modifiers/${kind}/${g.id}`}
                thumb={
                  <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                    <OptionsIcon />
                  </span>
                }
                title={g.name}
                badges={
                  <>
                    {!g.isActive && <Badge>{t("admin.list.hiddenBadge")}</Badge>}
                    {unavailable > 0 && <Badge variant="amber">{t("admin.modifiers.unavailable", { count: unavailable })}</Badge>}
                  </>
                }
                meta={metaLine(
                  t("admin.modifiers.options", { count: g.options.length }),
                  g.options.map((o) => o.name).join(messages.common.listSeparator),
                )}
                trailing={<VisibilitySwitch entity="modifier" id={g.id} name={g.name} isActive={g.isActive} />}
              />
            );
          })}
        </EntityList>
      )}
    </div>
  );
}
