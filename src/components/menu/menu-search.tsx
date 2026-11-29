"use client";

import { useMemo, useRef, useState } from "react";
import { BackIcon, SearchIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useI18n } from "@/i18n/client";
import { searchMenuItems, type MenuItem } from "@/lib/menu";
import { MenuItemRow } from "./menu-item-row";

/** Header search: a full-screen modal dialog that filters the menu as you type. */
export function MenuSearch({ items }: { items: MenuItem[] }) {
  const { t } = useI18n();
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
      <IconButton label={t("menu.search.open")} onClick={open}>
        <SearchIcon />
      </IconButton>

      <dialog
        ref={dialogRef}
        aria-label={t("menu.search.dialog")}
        onClose={() => setQuery("")}
        className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto bg-white p-0 text-ink"
        onClick={(e) => {
          // On pages whose header outlives navigation, a picked result must not leave the dialog open.
          if ((e.target as Element).closest("a")) e.currentTarget.close();
        }}
      >
        <div className="sticky top-0 z-10 border-b border-border bg-background">
          <div className="mx-auto flex h-(--header-h) max-w-2xl items-center gap-2 px-4">
            <IconButton label={t("menu.search.close")} onClick={() => dialogRef.current?.close()} className="-ms-2">
              <BackIcon />
            </IconButton>
            <InputGroup className="flex-1 rounded-full">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                ref={inputRef}
                type="search"
                aria-label={t("menu.search.open")}
                enterKeyHint="search"
                autoComplete="off"
                placeholder={t("menu.search.placeholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </InputGroup>
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 pb-8">
          <p aria-live="polite" className="py-4 text-sm text-muted-foreground">
            {searching ? t("menu.search.results", { count: results.length }) : t("menu.search.hint")}
          </p>
          {results.map((item) => (
            <MenuItemRow key={item.key} item={item} />
          ))}
          {searching && results.length === 0 && (
            <p className="py-10 text-center text-muted-foreground">{t("menu.search.none", { query: query.trim() })}</p>
          )}
        </div>
      </dialog>
    </>
  );
}
