import Link from "next/link";
import { connection } from "next/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { OrderList } from "@/components/order-list";
import { Card } from "@/components/ui";
import { formatMAD } from "@/lib/money";
import { ACTIVE_STATUSES, ORDER_STATUSES, STATUS_LABELS } from "@/lib/order-status";
import { getOrderStatsAdmin, listOrdersAdmin, type OrderFilter } from "@/server/services/orders";

const FILTERS: readonly OrderFilter[] = ["active", ...ORDER_STATUSES, "all"];

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const raw = (await searchParams).status;
  const filter = FILTERS.find((f) => f === raw) ?? "active";
  const [orders, stats] = await Promise.all([listOrdersAdmin(filter), getOrderStatsAdmin()]);
  await connection(); // relative times are computed per request

  const activeCount = ACTIVE_STATUSES.reduce((n, s) => n + (stats.queue[s] ?? 0), 0);
  const label = (f: OrderFilter) => {
    if (f === "all") return "Toutes";
    if (f === "active") return `En cours (${activeCount})`;
    const n = stats.queue[f];
    return n ? `${STATUS_LABELS[f]} (${n})` : STATUS_LABELS[f];
  };

  return (
    <div className="space-y-3">
      <AutoRefresh />
      <h1>Commandes</h1>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="p-3">
          <p className="text-xl font-bold text-amber-600">{stats.queue.PENDING ?? 0}</p>
          <p className="text-xs text-neutral-500">à confirmer</p>
        </Card>
        <Card className="p-3">
          <p className="text-xl font-bold">{stats.todayOrders}</p>
          <p className="text-xs text-neutral-500">commandes aujourd&apos;hui</p>
        </Card>
        <Card className="p-3">
          <p className="text-xl font-bold">{formatMAD(stats.todayRevenue)}</p>
          <p className="text-xs text-neutral-500">chiffre du jour</p>
        </Card>
      </div>
      <p className="text-xs text-neutral-500">
        « En attente » : le client a ouvert WhatsApp. Confirmez quand son message avec le même numéro de commande arrive. La
        page se met à jour toute seule.
      </p>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "active" ? "/admin/orders" : `/admin/orders?status=${f}`}
            className={`shrink-0 rounded-full px-3 py-1 ${f === filter ? "bg-ink text-white" : "bg-surface-2 hover:bg-line"}`}
          >
            {label(f)}
          </Link>
        ))}
      </nav>
      <OrderList orders={orders} hrefBase="/admin/orders" />
    </div>
  );
}
