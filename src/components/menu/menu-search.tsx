"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeftIcon, SearchIcon } from "@/components/icons";
import { IconButton } from "@/components/ui";
import { searchMenuItems, type MenuItem } from "@/lib/menu";
import { plural } from "@/lib/text";
import { MenuItemRow } from "./menu-item-row";

/** Header search: a full-screen modal dialog that filters the menu as you type. */
export function MenuSearch({ items }: { items: MenuItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchMenuItems(items, query), [items, query]);
  const searching = query.trim().length > 0;

  const open = () => {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  };

  return (
    <>
      <IconButton label="Rechercher un plat" onClick={open}>
        <SearchIcon />
      </IconButton>

      <dialog
        ref={dialogRef}
        aria-label="Rechercher dans la carte"
        onClose={() => setQuery("")}
        className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto bg-white p-0 text-ink"
      >
        <div className="sticky top-0 z-10 border-b border-line bg-white">
          <div className="mx-auto flex h-(--header-h) max-w-2xl items-center gap-2 px-4">
            <IconButton label="Fermer la recherche" onClick={() => dialogRef.current?.close()} className="-ml-2">
              <ChevronLeftIcon />
            </IconButton>
            <label htmlFor="menu-search" className="sr-only">
              Rechercher un plat
            </label>
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                id="menu-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Tacos, burger, boisson…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="rounded-full border-transparent bg-surface-2 pl-11 focus:border-ink"
              />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 pb-8">
          <p aria-live="polite" className="py-4 text-sm text-muted">
            {searching ? plural(results.length, "résultat") : "Cherchez un plat par son nom ou ses ingrédients."}
          </p>
          {results.map((item) => (
            <MenuItemRow key={item.key} item={item} />
          ))}
          {searching && results.length === 0 && (
            <p className="py-10 text-center text-muted">Aucun plat ne correspond à « {query.trim()} ».</p>
          )}
        </div>
      </dialog>
    </>
  );
}
