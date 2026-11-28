import { MenuItemRowSkeleton } from "@/components/menu/menu-item-row";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the menu layout (hero, tabs, rows) so content swaps in without a jump. */
export default function MenuLoading() {
  return (
    <div aria-busy aria-label="Chargement de la carte">
      <div className="bg-ink">
        <div className="mx-auto max-w-2xl space-y-3 px-4 pb-8 pt-[calc(var(--header-h)+1.5rem)]">
          <Skeleton className="size-16 rounded-2xl bg-white/10" />
          <Skeleton className="h-8 w-48 bg-white/10" />
          <Skeleton className="h-4 w-64 bg-white/10" />
        </div>
      </div>
      <div className="h-(--tabs-h) border-b border-border">
        <div className="mx-auto flex h-full max-w-2xl items-center gap-6 px-4">
          {["w-20", "w-28", "w-24", "w-16"].map((w) => (
            <Skeleton key={w} className={`h-4 rounded-md ${w}`} />
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-2xl px-4">
        <Skeleton className="mb-1 mt-8 h-7 w-40 rounded-md" />
        {Array.from({ length: 4 }, (_, i) => (
          <MenuItemRowSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
