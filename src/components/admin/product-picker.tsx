"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatMAD } from "@/lib/money";
import { SearchField } from "./list/list-toolbar";
import { useListQuery } from "./list/use-list-query";

export type PickableProduct = {
  id: string;
  name: string;
  categoryName: string;
  basePrice: number;
  /** Shown on the menu and in stock: the customer can pick it. */
  orderable: boolean;
};

/**
 * Tick products to offer, from a searchable list grouped by category. Inline (no dialog),
 * so it works the same on a phone.
 */
export function ProductPicker({
  products,
  selected,
  onToggle,
  onDone,
}: {
  /** In menu order, so categories come out grouped. */
  products: PickableProduct[];
  selected: ReadonlySet<string>;
  onToggle: (productId: string, on: boolean) => void;
  onDone: () => void;
}) {
  const search = useListQuery();
  const shown = products.filter((p) => search.matches(p.name, p.categoryName));
  const groups = new Map<string, PickableProduct[]>();
  for (const p of shown) groups.set(p.categoryName, [...(groups.get(p.categoryName) ?? []), p]);

  return (
    <div className="space-y-3 rounded-xl bg-muted/60 p-3">
      <SearchField value={search.query} onChange={search.setQuery} placeholder="Rechercher un produit" className="md:max-w-none" />
      <div className="max-h-72 overflow-y-auto rounded-xl bg-card ring-1 ring-border">
        {groups.size === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">Aucun produit ne correspond.</p>
        ) : (
          [...groups].map(([category, items]) => (
            <div key={category}>
              <p className="sticky top-0 z-10 bg-card/95 px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                {category}
              </p>
              <ul>
                {items.map((p) => (
                  <PickRow key={p.id} product={p} checked={selected.has(p.id)} onChange={(on) => onToggle(p.id, on)} />
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {selected.size} sélectionné{selected.size > 1 ? "s" : ""}
        </p>
        <Button size="sm" variant="secondary" className="bg-card" onClick={onDone}>
          Terminé
        </Button>
      </div>
    </div>
  );
}

function PickRow({ product, checked, onChange }: { product: PickableProduct; checked: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <li>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-muted/60">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
        <span className="flex-1 font-medium">{product.name}</span>
        <span className="text-sm tabular-nums text-muted-foreground">{product.orderable ? formatMAD(product.basePrice) : "Indisponible"}</span>
      </label>
    </li>
  );
}
