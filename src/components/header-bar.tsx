import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sticky top bar shared by every header. `elevated` = frosted white with a hairline;
 * otherwise transparent, for sitting over the store hero.
 */
export function HeaderBar({ elevated = true, children }: { elevated?: boolean; children: ReactNode }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 h-(--header-h) transition-[background-color,box-shadow] duration-200",
        elevated ? "bg-white/85 shadow-[0_1px_0_var(--color-border)] backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-full max-w-2xl items-center gap-3 px-4">{children}</div>
    </header>
  );
}

/** Glass pill grouping the header's icon buttons. */
export function ActionPill({ children }: { children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-white/95 p-0.5 shadow-sm ring-1 ring-black/5 backdrop-blur-md">
      {children}
    </div>
  );
}
