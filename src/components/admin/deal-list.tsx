"use client";

import { useState } from "react";
import { DiscountBadge } from "@/components/discounted-price";
import { DealsIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Badge } from "@/components/ui/badge";
import type { DealSchedule } from "@/lib/menu";
import { DealScheduleBadge } from "./deal-schedule";
import { EntityList, EntityRow, metaLine } from "./list/entity-row";
import { ListEmpty, NoResults } from "./list/list-empty";
import { FilterChips, ListToolbar, SearchField } from "./list/list-toolbar";
import { VisibilitySwitch } from "./list/quick-toggles";
import { matchesVisibility, useListQuery, visibilityChips, type VisibilityFilter } from "./list/use-list-query";

export type DealListItem = {
  id: string;
  name: string;
  discountPercent: number;
  imagePublicId: string | null;
  isActive: boolean;
  /** Computed on the server, for the time of the request. */
  schedule: DealSchedule;
  /** "Du 1 déc. au 31 déc.", when dated. */
  range: string | null;
};

const SEARCH_FROM = 8;

/** The deals, with where their dates put them and a visibility switch. */
export function DealList({ deals }: { deals: DealListItem[] }) {
  const search = useListQuery();
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");

  if (!deals.length) {
    return (
      <ListEmpty icon={<DealsIcon />} title="Aucune offre" createHref="/admin/deals/new" createLabel="Créer une offre">
        Une offre est un menu à prix fixe : le client choisit un produit pour chaque étape (burger, accompagnement, boisson…).
      </ListEmpty>
    );
  }

  const shown = deals.filter((d) => matchesVisibility(visibility, d.isActive) && search.matches(d.name));
  const hasHidden = deals.some((d) => !d.isActive);

  return (
    <div className="space-y-5">
      {(deals.length >= SEARCH_FROM || hasHidden) && (
        <ListToolbar>
          {deals.length >= SEARCH_FROM && <SearchField value={search.query} onChange={search.setQuery} placeholder="Rechercher une offre" />}
          {hasHidden && <FilterChips label="Filtrer par visibilité" value={visibility} onChange={setVisibility} chips={visibilityChips(deals, true)} />}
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
          {shown.map((d) => (
            <EntityRow
              key={d.id}
              href={`/admin/deals/${d.id}`}
              thumb={<ItemThumb imagePublicId={d.imagePublicId} px={56} dimmed={!d.isActive || d.schedule === "ended"} className="size-14 rounded-xl" />}
              title={d.name}
              badges={
                <>
                  <DiscountBadge percent={d.discountPercent} />
                  {!d.isActive && <Badge>Masquée</Badge>}
                  <DealScheduleBadge schedule={d.schedule} />
                </>
              }
              meta={metaLine("Sur chaque produit choisi", d.range)}
              trailing={<VisibilitySwitch entity="deal" id={d.id} name={d.name} isActive={d.isActive} />}
            />
          ))}
        </EntityList>
      )}
    </div>
  );
}
