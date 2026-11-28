import Link from "next/link";
import { CloudImage } from "@/components/cloud-image";
import { DishIcon, PlusIcon } from "@/components/icons";
import { Badge, Skeleton } from "@/components/ui";
import type { MenuItem } from "@/lib/menu";
import { formatMAD } from "@/lib/money";
import { cx } from "@/lib/text";

const rowClass = "group flex gap-4 border-b border-line py-5";
const thumbClass = "size-28 shrink-0 overflow-hidden rounded-2xl sm:size-32";

/**
 * A menu row, Glovo-style: photo left; name + price, description, then the add affordance.
 * The whole row is one link (the "+" is visual only); sold-out items aren't interactive.
 * Presentational and client-safe, so search results reuse it.
 */
export function MenuItemRow({ item, eager = false }: { item: MenuItem; eager?: boolean }) {
  const content = (
    <>
      <div className={cx(thumbClass, "bg-surface-2", !item.isAvailable && "opacity-50 grayscale")}>
        {item.imagePublicId ? (
          <CloudImage publicId={item.imagePublicId} alt="" width={128} height={128} sizes="128px" loading={eager ? "eager" : "lazy"} className="size-full" />
        ) : (
          <div className="grid size-full place-items-center text-muted/60">
            <DishIcon className="size-8" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base font-medium leading-snug">{item.name}</h3>
          <p className="shrink-0 whitespace-nowrap text-sm tabular-nums">{formatMAD(item.price)}</p>
        </div>
        {item.isDeal && (
          <Badge tone="brand" className="mt-1.5 self-start">
            Offre
          </Badge>
        )}
        {item.description && <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-muted">{item.description}</p>}

        <div className="mt-auto flex justify-end pt-3">
          {item.isAvailable ? (
            <span
              aria-hidden
              className="grid size-10 place-items-center rounded-full bg-surface-2 transition group-hover:bg-brand group-active:scale-90"
            >
              <PlusIcon />
            </span>
          ) : (
            <Badge>Épuisé</Badge>
          )}
        </div>
      </div>
    </>
  );

  return item.isAvailable ? (
    <Link href={item.href} className={rowClass}>
      {content}
    </Link>
  ) : (
    <div className={rowClass} aria-disabled>
      {content}
    </div>
  );
}

export function MenuItemRowSkeleton() {
  return (
    <div className={rowClass} aria-hidden>
      <Skeleton className={thumbClass} />
      <div className="flex flex-1 flex-col gap-2 pt-1">
        <Skeleton className="rounded-md h-4 w-3/5" />
        <Skeleton className="rounded-md h-3 w-full" />
        <Skeleton className="rounded-md h-3 w-4/5" />
        <Skeleton className="mt-auto size-10 self-end rounded-full" />
      </div>
    </div>
  );
}
