"use client";

import { useState } from "react";
import { CategoriesIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Badge } from "@/components/ui/badge";
import { plural } from "@/lib/text";
import { EntityList, EntityRow } from "./list/entity-row";
import { ListEmpty, NoResults } from "./list/list-empty";
import { FilterChips, ListToolbar, SearchField } from "./list/list-toolbar";
import { VisibilitySwitch } from "./list/quick-toggles";
import { matchesVisibility, useListQuery, visibilityChips, type VisibilityFilter } from "./list/use-list-query";
import { GuardedLink } from "./shell/unsaved-changes";

export type CategoryListItem = {
  id: string;
  name: string;
  slug: string;
  imagePublicId: string | null;
  isActive: boolean;
  productCount: number;
};

/** Search is only worth its space on a longer list. */
const SEARCH_FROM = 8;

/** The menu's categories, in menu order, each with its product count and a visibility switch. */
export function CategoryList({ categories }: { categories: CategoryListItem[] }) {
  const search = useListQuery();
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");

  if (!categories.length) {
    return (
      <ListEmpty icon={<CategoriesIcon />} title="Aucune catégorie" createHref="/admin/categories/new" createLabel="Créer une catégorie">
        Les catégories rangent la carte en rubriques : Burgers, Tacos, Boissons…
      </ListEmpty>
    );
  }

  const shown = categories.filter((c) => matchesVisibility(visibility, c.isActive) && search.matches(c.name, c.slug));
  const hasHidden = categories.some((c) => !c.isActive);

  return (
    <div className="space-y-5">
      {(categories.length >= SEARCH_FROM || hasHidden) && (
        <ListToolbar>
          {categories.length >= SEARCH_FROM && <SearchField value={search.query} onChange={search.setQuery} placeholder="Rechercher une catégorie" />}
          {hasHidden && <FilterChips label="Filtrer par visibilité" value={visibility} onChange={setVisibility} chips={visibilityChips(categories, true)} />}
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
          {shown.map((c) => (
            <EntityRow
              key={c.id}
              href={`/admin/categories/${c.id}`}
              thumb={<ItemThumb imagePublicId={c.imagePublicId} px={56} dimmed={!c.isActive} className="size-14 rounded-xl" />}
              title={c.name}
              badges={!c.isActive && <Badge>Masquée</Badge>}
              meta={
                c.productCount ? (
                  <GuardedLink href={`/admin/products?category=${c.id}`} className="relative z-10 hover:text-foreground hover:underline">
                    {plural(c.productCount, "produit")}
                  </GuardedLink>
                ) : (
                  "Aucun produit"
                )
              }
              trailing={<VisibilitySwitch entity="category" id={c.id} name={c.name} isActive={c.isActive} />}
            />
          ))}
        </EntityList>
      )}
    </div>
  );
}
