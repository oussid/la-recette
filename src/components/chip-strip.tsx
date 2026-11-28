import Link from "next/link";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export type Chip = { href: string; label: string; active: boolean };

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
              "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              c.active ? "bg-foreground text-background" : "bg-muted hover:bg-border",
            )}
          >
            {c.label}
          </Link>
        ))}
      </nav>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
