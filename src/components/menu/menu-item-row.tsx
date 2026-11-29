"use client";

import { DiscountedPrice } from "@/components/discounted-price";
import { PlusIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import type { MenuItem } from "@/lib/menu";
import { cn } from "@/lib/utils";
import { ItemThumb } from "./item-thumb";

const rowClass = "group flex scroll-mt-(--sticky-offset) gap-4 border-b border-border py-5";
const thumbClass = "size-28 rounded-2xl sm:size-32";

/**
 * A menu row, Glovo-style: photo left; name + price, description, then the add affordance.
 * The whole row is one link (the "+" is visual only); sold-out items aren't interactive.
 * Presentational and client-safe, so search results reuse it. `id` makes the row an
 * anchor (item pages link back to it); only the menu itself passes one, so ids stay unique.
 */
export function MenuItemRow({ item, id, eager = false }: { item: MenuItem; id?: string; eager?: boolean }) {
  const { t, money } = useI18n();
  const content = (
    <>
      <ItemThumb imagePublicId={item.imagePublicId} px={128} eager={eager} dimmed={!item.isAvailable} className={thumbClass} />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base font-medium leading-snug">{item.name}</h3>
          {!item.deal && <p className="shrink-0 whitespace-nowrap text-sm tabular-nums">{money(item.price)}</p>}
        </div>
        {item.deal && (
          <DiscountedPrice
            price={item.price}
            original={item.deal.originalPrice}
            percent={item.deal.percent}
            from={item.deal.from}
            className="mt-1 text-sm font-semibold"
          />
        )}
        {item.description && <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-muted-foreground">{item.description}</p>}

        <div className="mt-auto flex justify-end pt-3">
          {item.isAvailable ? (
            <span
              aria-hidden
              className="grid size-10 place-items-center rounded-full bg-muted transition group-hover:bg-brand group-active:scale-90"
            >
              <PlusIcon />
            </span>
          ) : (
            <Badge>{t("menu.soldOut")}</Badge>
          )}
        </div>
      </div>
    </>
  );

  return item.isAvailable ? (
    <Link id={id} href={item.href} className={rowClass}>
      {content}
    </Link>
  ) : (
    <div id={id} className={rowClass} aria-disabled>
      {content}
    </div>
  );
}

export function MenuItemRowSkeleton() {
  return (
    <div className={rowClass} aria-hidden>
      <Skeleton className={cn(thumbClass, "shrink-0")} />
      <div className="flex flex-1 flex-col gap-2 pt-1">
        <Skeleton className="rounded-md h-4 w-3/5" />
        <Skeleton className="rounded-md h-3 w-full" />
        <Skeleton className="rounded-md h-3 w-4/5" />
        <Skeleton className="mt-auto size-10 self-end rounded-full" />
      </div>
    </div>
  );
}
