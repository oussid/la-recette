"use client";

import { useState } from "react";
import { ProductsIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Badge } from "@/components/ui/badge";
import { formatMAD } from "@/lib/money";
import { plural } from "@/lib/text";
import { EntityRow, ListGroup, metaLine } from "./list/entity-row";
import { ListEmpty, NoResults } from "./list/list-empty";
import { FilterChips, ListToolbar, SearchField } from "./list/list-toolbar";
import { AvailabilitySwitch } from "./list/quick-toggles";
import { RowMenu } from "./list/row-menu";
import { useListQuery } from "./list/use-list-query";

export type ProductListItem = {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  imagePublicId: string | null;
  isActive: boolean;
  isAvailable: boolean;
  sectionCount: number;
  categoryId: string;
};

type Category = { id: string; name: string };
type Status = "all" | "soldout" | "hidden";

/**
 * Products by category, with search, a category and a status filter, and an "En stock"
 * switch on each row so a sold-out dish is one tap away.
 */
export function ProductList({
  products,
  categories,
  initialCategory,
}: {
  products: ProductListItem[];
  /** In menu order; each product's category is among them. */
  categories: Category[];
  initialCategory?: string;
}) {
  const search = useListQuery();
  const [category, setCategory] = useState(categories.some((c) => c.id === initialCategory) ? initialCategory! : "all");
  const [status, setStatus] = useState<Status>("all");

  if (!products.length) {
    return (
      <ListEmpty icon={<ProductsIcon />} title="Aucun produit" createHref="/admin/products/new" createLabel="Créer un produit">
        Ajoutez les plats de votre carte, avec leur prix, leur photo et leurs options.
      </ListEmpty>
    );
  }

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const shown = products.filter(
    (p) =>
      (category === "all" || p.categoryId === category) &&
      (status === "all" || (status === "soldout" ? !p.isAvailable : !p.isActive)) &&
      search.matches(p.name, p.description, categoryName.get(p.categoryId)),
  );
  const groups = categories
    .map((c) => ({ ...c, items: shown.filter((p) => p.categoryId === c.id) }))
    .filter((g) => g.items.length);
  const reset = () => {
    search.setQuery("");
    setCategory("all");
    setStatus("all");
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <ListToolbar>
          <SearchField value={search.query} onChange={search.setQuery} placeholder="Rechercher un produit" />
          <FilterChips
            label="Filtrer par état"
            value={status}
            onChange={setStatus}
            chips={[
              { value: "all", label: "Tous", count: products.length },
              { value: "soldout", label: "Épuisés", count: products.filter((p) => !p.isAvailable).length },
              { value: "hidden", label: "Masqués", count: products.filter((p) => !p.isActive).length },
            ]}
          />
        </ListToolbar>
        {categories.length > 1 && (
          <FilterChips
            label="Filtrer par catégorie"
            value={category}
            onChange={setCategory}
            chips={[
              { value: "all", label: "Toutes les catégories" },
              ...categories.map((c) => ({ value: c.id, label: c.name, count: products.filter((p) => p.categoryId === c.id).length })),
            ]}
          />
        )}
      </div>

      {groups.length === 0 ? (
        <NoResults onReset={reset} />
      ) : (
        groups.map((g) => (
          <ListGroup key={g.id} title={g.name} count={g.items.length}>
            {g.items.map((p) => (
              <EntityRow
                key={p.id}
                href={`/admin/products/${p.id}`}
                thumb={<ItemThumb imagePublicId={p.imagePublicId} px={56} dimmed={!p.isAvailable || !p.isActive} className="size-14 rounded-xl" />}
                title={p.name}
                badges={
                  <>
                    {!p.isActive && <Badge>Masqué</Badge>}
                    {!p.isAvailable && <Badge variant="amber">Épuisé</Badge>}
                  </>
                }
                meta={metaLine(formatMAD(p.basePrice), p.sectionCount > 0 && plural(p.sectionCount, "section d'options", "sections d'options"))}
                trailing={
                  <>
                    <AvailabilitySwitch id={p.id} name={p.name} isAvailable={p.isAvailable} />
                    <RowMenu entity="product" id={p.id} name={p.name} isActive={p.isActive} editHref={`/admin/products/${p.id}`} />
                  </>
                }
              />
            ))}
          </ListGroup>
        ))
      )}
    </div>
  );
}
