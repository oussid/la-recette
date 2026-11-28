import Link from "next/link";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Card } from "@/components/ui";
import { ageMs, timeAgo } from "@/lib/dates";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS } from "@/lib/order-status";
import type { OrderRow } from "@/server/services/orders";

/** A pending order this old was most likely never sent on WhatsApp. */
const STALE_PENDING_MS = 60 * 60_000;

export function OrderList({ orders, hrefBase }: { orders: OrderRow[]; hrefBase: string }) {
  if (!orders.length) return <p className="text-neutral-500">Aucune commande.</p>;
  return (
    <div className="space-y-2">
      {orders.map((o) => {
        const stale = o.status === "PENDING" && ageMs(o.createdAt) > STALE_PENDING_MS;
        return (
          <Link key={o.id} href={`${hrefBase}/${o.id}`} className="block">
            <Card className={`space-y-1 text-sm ${stale ? "opacity-60" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">
                  n°{o.number} · {o.customerName}
                </p>
                <OrderStatusBadge status={o.status} />
              </div>
              <p className="line-clamp-2 text-neutral-600">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
              <div className="flex items-center justify-between gap-2 text-neutral-500">
                <span>
                  {FULFILMENT_LABELS[o.fulfilment]} · {timeAgo(o.createdAt)}
                  {stale && " · probablement jamais envoyée"}
                </span>
                <span className="font-semibold text-neutral-900">{formatMAD(o.total)}</span>
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
