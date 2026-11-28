import { connection } from "next/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { OrderList } from "@/components/order-list";
import { ChipStrip } from "@/components/chip-strip";
import { Card, CardContent } from "@/components/ui/card";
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
        <Stat value={stats.queue.PENDING ?? 0} label="à confirmer" highlight />
        <Stat value={stats.todayOrders} label="commandes aujourd'hui" />
        <Stat value={formatMAD(stats.todayRevenue)} label="chiffre du jour" />
      </div>
      <p className="text-xs text-muted-foreground">
        « En attente » : le client a ouvert WhatsApp. Confirmez quand son message avec le même numéro de commande arrive. La
        page se met à jour toute seule.
      </p>
      <ChipStrip
        label="Filtrer les commandes"
        chips={FILTERS.map((f) => ({
          href: f === "active" ? "/admin/orders" : `/admin/orders?status=${f}`,
          label: label(f),
          active: f === filter,
        }))}
      />
      <OrderList orders={orders} hrefBase="/admin/orders" showCustomer />
    </div>
  );
}

function Stat({ value, label, highlight = false }: { value: number | string; label: string; highlight?: boolean }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className={highlight && value ? "text-xl font-bold text-amber-600" : "text-xl font-bold"}>{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
