import Link from "next/link";
import { ChevronRightIcon, FulfilmentIcon } from "@/components/icons";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { timeAgo } from "@/lib/dates";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS, isStalePending } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import type { OrderRow } from "@/server/services/orders";

/** Order cards linking to `{hrefBase}/{id}`. `showCustomer` adds who ordered, for the kitchen. */
export function OrderList({ orders, hrefBase, showCustomer = false }: { orders: OrderRow[]; hrefBase: string; showCustomer?: boolean }) {
  if (!orders.length) return <p className="py-6 text-center text-muted-foreground">Aucune commande.</p>;
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id}>
          <OrderCard order={o} href={`${hrefBase}/${o.id}`} showCustomer={showCustomer} />
        </li>
      ))}
    </ul>
  );
}

function OrderCard({ order: o, href, showCustomer }: { order: OrderRow; href: string; showCustomer: boolean }) {
  const stale = isStalePending(o);
  return (
    <Link href={href} className="group block rounded-2xl transition active:scale-[0.99]">
      <Card className={cn("transition-shadow group-hover:shadow-md", stale && "opacity-60")}>
        <CardContent className="flex items-center gap-3.5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft">
            <FulfilmentIcon fulfilment={o.fulfilment} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate font-bold">
                {showCustomer ? `n°${o.number} · ${o.customerName}` : `Commande n°${o.number}`}
              </p>
              <p className="shrink-0 font-semibold tabular-nums">{formatMAD(o.total)}</p>
            </div>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <OrderStatusBadge status={o.status} />
              <span>
                {FULFILMENT_LABELS[o.fulfilment]} · {timeAgo(o.createdAt)}
                {stale && " · probablement jamais envoyée"}
              </span>
            </div>
          </div>
          <ChevronRightIcon className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}
