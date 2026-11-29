import { MenuItemRowSkeleton } from "@/components/menu/menu-item-row";
import { Skeleton } from "@/components/ui/skeleton";
import { getI18n } from "@/i18n/server";

/** Mirrors the menu layout (hero, tabs, rows) so content swaps in without a jump. */
export default async function MenuLoading() {
  const { t } = await getI18n();
  return (
    <div aria-busy aria-label={t("menu.loading")}>
      <div className="rounded-b-[50%_1.75rem] bg-ink sm:rounded-b-[50%_2.5rem]">
        <div className="mx-auto flex max-w-2xl flex-col items-center px-4 pb-12 pt-(--header-h)">
          <Skeleton className="size-40 rounded-full bg-white/10 sm:size-48" />
          <Skeleton className="mt-4 h-3 w-40 bg-white/10" />
          <Skeleton className="mt-3 h-4 w-64 bg-white/10" />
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
