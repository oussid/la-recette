"use client";

import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type Chip = { href: string; label: string; active: boolean; count?: number };

/**
 * A row of link pills that scrolls sideways when it overflows: swipe on touch, a thin
 * scrollbar on desktop. The active pill is ink-filled and marked as the current page.
 */
export function ChipStrip({ label, chips }: { label: string; chips: Chip[] }) {
  return (
    <ScrollArea className="-mx-4">
      <nav aria-label={label} className="flex w-max gap-2 px-4 pb-3">
        {chips.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            aria-current={c.active ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              c.active ? "bg-foreground text-background" : "bg-muted hover:bg-border",
            )}
          >
            {c.label}
            {!!c.count && <span className={cn("tabular-nums", c.active ? "text-background/60" : "text-muted-foreground")}>{c.count}</span>}
          </Link>
        ))}
      </nav>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
