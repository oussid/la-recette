import { connection } from "next/server";
import type { ReactNode } from "react";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";
import type { I18n } from "@/i18n/translator";
import { menuItemKey, relatedMenuItems, toMenuSections, type MenuItem } from "@/lib/menu";
import { getMenu } from "@/server/services/menu";

const cardClass = "w-32 shrink-0 snap-start sm:w-36";
const thumbClass = "aspect-square w-full rounded-2xl";

/** "Vous aimerez aussi": a swipeable row of the other items from the same menu section. */
export async function ItemSuggestions({ type, id }: { type: "product" | "deal"; id: string }) {
  await connection(); // deal liveness depends on the current time, like the menu page
  const i18n = await getI18n();
  const items = relatedMenuItems(toMenuSections(await getMenu(), i18n), menuItemKey(type, id));
  if (!items.length) return null;
  return (
    <Shelf title={i18n.t("item.suggestions")}>
      {items.map((item) => (
        <SuggestionCard key={item.key} item={item} i18n={i18n} />
      ))}
    </Shelf>
  );
}

function SuggestionCard({ item, i18n }: { item: MenuItem; i18n: I18n }) {
  return (
    <li className={cardClass}>
      <Link href={item.href} className="group block rounded-2xl">
        <ItemThumb imagePublicId={item.imagePublicId} px={144} className={`${thumbClass} transition group-active:scale-[0.97]`} />
        <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug">{item.name}</p>
        <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">{i18n.money(item.price)}</p>
      </Link>
    </li>
  );
}

export async function SuggestionsSkeleton() {
  const { t } = await getI18n();
  return (
    <Shelf title={t("item.suggestions")} busy>
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className={cardClass}>
          <Skeleton className={thumbClass} />
          <Skeleton className="mt-2 h-4 w-4/5 rounded-md" />
          <Skeleton className="mt-1.5 h-4 w-1/2 rounded-md" />
        </li>
      ))}
    </Shelf>
  );
}

function Shelf({ title, busy, children }: { title: string; busy?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby="suggestions-title" aria-busy={busy} className="pt-12">
      <h2 id="suggestions-title" className="text-xl font-bold tracking-tight">
        {title}
      </h2>
      <ul className="scrollbar-none -mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
        {children}
      </ul>
    </section>
  );
}
