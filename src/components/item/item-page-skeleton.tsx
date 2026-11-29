import { Skeleton } from "@/components/ui/skeleton";
import { getI18n } from "@/i18n/server";
import { SuggestionsSkeleton } from "./item-suggestions";

/** Mirrors the item page (photo, intro, a section of options) so content swaps in without a jump. */
export async function ItemPageSkeleton() {
  const { t } = await getI18n();
  return (
    <div aria-busy aria-label={t("item.loading")}>
      <Skeleton className="mx-auto aspect-4/3 max-h-[60vh] max-w-2xl sm:rounded-b-3xl" />
      <div className="mx-auto max-w-2xl px-4">
        <Skeleton className="mt-5 h-8 w-3/4 rounded-md" />
        <Skeleton className="mt-2.5 h-5 w-24 rounded-md" />
        <Skeleton className="mt-3 h-4 w-full rounded-md" />
        <Skeleton className="mt-10 h-6 w-1/2 rounded-md" />
        <Skeleton className="mt-1.5 h-4 w-32 rounded-md" />
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex min-h-14 items-center justify-between">
            <Skeleton className="h-4 w-2/5 rounded-md" />
            <Skeleton className="size-6 rounded-md" />
          </div>
        ))}
        <SuggestionsSkeleton />
      </div>
    </div>
  );
}
