import Link from "next/link";
import { Card } from "@/components/ui";
import { formatMAD } from "@/lib/money";
import type { OrderStatus } from "@/lib/order-status";

type Row = { id: string; status: OrderStatus; total: number; createdAt: Date; customerName: string };

export function OrderList({ orders, hrefBase }: { orders: Row[]; hrefBase: string }) {
  if (!orders.length) return <p className="text-neutral-500">No orders yet.</p>;
  return (
    <div className="space-y-2">
      {orders.map((o) => (
        <Link key={o.id} href={`${hrefBase}/${o.id}`} className="block">
          <Card className="flex justify-between text-sm">
            <div>
              <p className="font-semibold">#{o.id.slice(0, 8)} · {o.customerName}</p>
              <p className="text-neutral-500">{o.createdAt.toLocaleString("fr-MA")}</p>
            </div>
            <div className="text-right">
              <p>{formatMAD(o.total)}</p>
              <p className="font-semibold">{o.status}</p>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
