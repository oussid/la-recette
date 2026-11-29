"use client";

import { useState } from "react";
import { CategoriesIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/client";
import { reorderCategoriesAction } from "@/server/actions/admin";
import { ListEmpty, NoResults } from "./list/list-empty";
import { FilterChips, ListToolbar, SearchField } from "./list/list-toolbar";
import { VisibilitySwitch } from "./list/quick-toggles";
import { OrderLockedHint, SortableEntityList } from "./list/sortable-list";
import { matchesVisibility, useListQuery, visibilityChips, type VisibilityFilter } from "./list/use-list-query";
import { GuardedLink } from "./shell/unsaved-changes";

export type CategoryListItem = {
  id: string;
  name: string;
  imagePublicId: string | null;
  isActive: boolean;
  productCount: number;
};

/** Search is only worth its space on a longer list. */
const SEARCH_FROM = 8;

/**
 * The menu's categories, in menu order, each with its product count and a visibility switch.
 * Dragging a row's grip changes the order, once no search or filter narrows the list.
 */
export function CategoryList({ categories }: { categories: CategoryListItem[] }) {
  const i18n = useI18n();
  const { t } = i18n;
  const search = useListQuery();
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");

  if (!categories.length) {
    return (
      <ListEmpty icon={<CategoriesIcon />} title={t("admin.categories.empty")} createHref="/admin/categories/new" createLabel={t("admin.categories.create")}>
        {t("admin.categories.emptyHint")}
      </ListEmpty>
    );
  }

  const shown = categories.filter((c) => matchesVisibility(visibility, c.isActive) && search.matches(c.name));
  const hasHidden = categories.some((c) => !c.isActive);
  const filtered = shown.length !== categories.length;

  return (
    <div className="space-y-5">
      {(categories.length >= SEARCH_FROM || hasHidden) && (
        <ListToolbar>
          {categories.length >= SEARCH_FROM && (
            <SearchField value={search.query} onChange={search.setQuery} placeholder={t("admin.categories.search")} />
          )}
          {hasHidden && (
            <FilterChips
              label={t("admin.list.filterVisibility")}
              value={visibility}
              onChange={setVisibility}
              chips={visibilityChips(categories, i18n, true)}
            />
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
        <div className="space-y-2">
          {filtered && <OrderLockedHint />}
          <SortableEntityList
            items={shown}
            locked={filtered}
            save={(ids) => reorderCategoriesAction({ ids })}
            row={(c) => ({
              href: `/admin/categories/${c.id}`,
              thumb: <ItemThumb imagePublicId={c.imagePublicId} px={56} dimmed={!c.isActive} className="size-14 rounded-xl" />,
              badges: !c.isActive && <Badge>{t("admin.list.hiddenBadgeFeminine")}</Badge>,
              meta: c.productCount ? (
                <GuardedLink href={`/admin/products?category=${c.id}`} className="relative z-10 hover:text-foreground hover:underline">
                  {t("admin.categories.products", { count: c.productCount })}
                </GuardedLink>
              ) : (
                t("admin.categories.noProducts")
              ),
              trailing: <VisibilitySwitch entity="category" id={c.id} name={c.name} isActive={c.isActive} />,
            })}
          />
        </div>
      )}
    </div>
  );
}
