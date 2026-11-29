"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useI18n } from "@/i18n/client";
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
  const { t } = useI18n();
  const search = useListQuery();
  const shown = products.filter((p) => search.matches(p.name, p.categoryName));
  const groups = new Map<string, PickableProduct[]>();
  for (const p of shown) groups.set(p.categoryName, [...(groups.get(p.categoryName) ?? []), p]);

  return (
    <div className="space-y-3 rounded-xl bg-muted/60 p-3">
      <SearchField value={search.query} onChange={search.setQuery} placeholder={t("admin.products.search")} className="md:max-w-none" />
      <div className="max-h-72 overflow-y-auto rounded-xl bg-card ring-1 ring-border">
        {groups.size === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">{t("admin.products.picker.none")}</p>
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
          {t("admin.products.picker.selected", { count: selected.size })}
        </p>
        <Button size="sm" variant="secondary" className="bg-card" onClick={onDone}>
          {t("admin.products.picker.done")}
        </Button>
      </div>
    </div>
  );
}

function PickRow({ product, checked, onChange }: { product: PickableProduct; checked: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  const { t, money } = useI18n();
  return (
    <li>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-muted/60">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
        <span className="flex-1 font-medium">{product.name}</span>
        <span className="text-sm tabular-nums text-muted-foreground">{product.orderable ? money(product.basePrice) : t("admin.list.unavailable")}</span>
      </label>
    </li>
  );
}
