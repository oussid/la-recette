import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { FulfilmentIcon, MapPinIcon } from "@/components/icons";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { timeAgo } from "@/lib/dates";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS, isStalePending, primaryNextStatus, STATUS_ACTIONS, STATUS_LABELS } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { updateOrderStatusAction } from "@/server/actions/admin";
import type { OrderRow } from "@/server/services/orders";

/**
 * An order in the kitchen queue: who, what, how much, how long ago, and a one-tap button
 * for its next step. The card opens the order; cancelling is only offered there.
 */
export function OrderQueueCard({ order: o }: { order: OrderRow }) {
  const stale = isStalePending(o);
  const next = primaryNextStatus(o.status, o.fulfilment);
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        stale && "bg-card/60",
      )}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft", stale && "opacity-50")}>
          <FulfilmentIcon fulfilment={o.fulfilment} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <Link href={`/admin/orders/${o.id}`} className="truncate font-bold outline-none after:absolute after:inset-0 after:rounded-2xl">
              n°{o.number} · {o.customerName}
            </Link>
            <span className="shrink-0 font-bold tabular-nums">{formatMAD(o.total)}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {FULFILMENT_LABELS[o.fulfilment]} · {timeAgo(o.createdAt)}
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-snug">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
      {o.address && (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon className="size-4" />
          <span className="truncate">{o.address}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <OrderStatusBadge status={o.status} />
          {stale && <span>Probablement jamais envoyée</span>}
        </div>
        {next && (
          <ActionButton
            action={updateOrderStatusAction}
            input={{ id: o.id, status: next }}
            variant={stale ? "secondary" : "default"}
            size="sm"
            success={`Commande n°${o.number} : ${STATUS_LABELS[next].toLowerCase()}`}
            className="relative z-10"
          >
            {STATUS_ACTIONS[next]}
          </ActionButton>
        )}
      </div>
    </article>
  );
}
