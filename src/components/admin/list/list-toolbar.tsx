"use client";

import type { ReactNode } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Search box and filter chips above a list. */
export function ListToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3 md:flex-row md:items-center">{children}</div>;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <InputGroup className={cn("bg-card ring-1 ring-border md:max-w-sm", className)}>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        placeholder={placeholder}
        aria-label={placeholder}
        className="[&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-sm" aria-label={t("admin.list.clearSearch")} onClick={() => onChange("")}>
            <CloseIcon className="size-4" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

export type FilterChip<T extends string> = { value: T; label: string; count?: number };

/** Pick one filter: pressed-state pills that scroll sideways when they overflow. */
export function FilterChips<T extends string>({
  label,
  value,
  onChange,
  chips,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  chips: FilterChip<T>[];
}) {
  return (
    <ScrollArea className="-mx-4 min-w-0 md:mx-0">
      <div role="group" aria-label={label} className="flex w-max gap-2 px-4 pb-1 md:px-0">
        {chips.map((c) => {
          const active = c.value === value;
          return (
            <button
              key={c.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(c.value)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                active ? "bg-foreground text-background" : "bg-card ring-1 ring-border hover:bg-muted",
              )}
            >
              {c.label}
              {c.count !== undefined && (
                <span className={cn("tabular-nums", active ? "text-background/60" : "text-muted-foreground")}>{c.count}</span>
              )}
            </button>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
