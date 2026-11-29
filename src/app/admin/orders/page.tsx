import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AdminPage } from "@/components/admin/page";
import { OrderQueueCard } from "@/components/admin/orders/order-queue-card";
import { AutoRefresh } from "@/components/auto-refresh";
import { ChipStrip } from "@/components/chip-strip";
import { EmptyState } from "@/components/empty-state";
import { AlertIcon, ClockIcon, OrdersIcon } from "@/components/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatMAD } from "@/lib/money";
import { ACTIVE_STATUSES, isStalePending, ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import { orderingBlock } from "@/lib/restaurant";
import { getOrderStatsAdmin, listOrdersAdmin, type OrderFilter, type OrderRow } from "@/server/services/orders";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = { title: "Commandes" };

const FILTERS: readonly OrderFilter[] = ["active", ...ORDER_STATUSES, "all"];

/** The filters offered as chips; the active stages already have their own section in "En cours". */
const CHIPS: readonly { filter: OrderFilter; label: string }[] = [
  { filter: "active", label: "En cours" },
  { filter: "PENDING", label: "À confirmer" },
  { filter: "COMPLETED", label: "Terminées" },
  { filter: "CANCELLED", label: "Annulées" },
  { filter: "all", label: "Toutes" },
];

/** Section titles of the "En cours" view, one per stage, in the order orders move through them. */
const STAGE_TITLES: Partial<Record<OrderStatus, string>> = {
  PENDING: "À confirmer",
  CONFIRMED: "Confirmées",
  PREPARING: "En préparation",
  READY: "Prêtes",
  OUT_FOR_DELIVERY: "En livraison",
};

const hrefFor = (f: OrderFilter) => (f === "active" ? "/admin/orders" : `/admin/orders?status=${f}`);

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const raw = (await searchParams).status;
  const filter = FILTERS.find((f) => f === raw) ?? "active";
  const [orders, stats, settings] = await Promise.all([listOrdersAdmin(filter), getOrderStatsAdmin(), getStoreSettings()]);
  await connection(); // relative times, staleness and opening hours are computed per request
  const blocked = orderingBlock(settings, new Date());

  const pending = stats.queue.PENDING ?? 0;
  const activeCount = ACTIVE_STATUSES.reduce((n, s) => n + (stats.queue[s] ?? 0), 0);
  const counts: Partial<Record<OrderFilter, number>> = { active: activeCount, PENDING: pending };

  return (
    <AdminPage
      title="Commandes"
      description={
        <span className="inline-flex items-center gap-2 text-sm">
          <span aria-hidden className="size-2 animate-pulse rounded-full bg-green-500 motion-reduce:animate-none" />
          Se met à jour automatiquement
        </span>
      }
    >
      <AutoRefresh />

      {blocked && (
        <Alert>
          <ClockIcon />
          <AlertTitle>{blocked.title}</AlertTitle>
          <AlertDescription>
            Les clients voient la carte, mais ne peuvent pas commander.{" "}
            <Link href="/admin/settings" className="font-semibold underline underline-offset-2">
              Ouvrir les réglages
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="À confirmer" value={pending} href={pending ? hrefFor("PENDING") : undefined} highlight={pending > 0} />
        <StatTile label="En cours" value={activeCount} />
        <StatTile label="Commandes du jour" value={stats.todayOrders} />
        <StatTile label="Chiffre du jour" value={formatMAD(stats.todayRevenue)} />
      </div>

      {pending > 0 && filter !== "COMPLETED" && filter !== "CANCELLED" && (
        <Alert variant="warning">
          <AlertIcon />
          <AlertTitle>{plural(pending, "commande")} en attente de confirmation</AlertTitle>
          <AlertDescription>
            Le client a ouvert WhatsApp pour l&apos;envoyer. Confirmez quand son message avec le même numéro de commande est arrivé.
          </AlertDescription>
        </Alert>
      )}

      <ChipStrip
        label="Filtrer les commandes"
        chips={CHIPS.map((c) => ({ href: hrefFor(c.filter), label: c.label, active: c.filter === filter, count: counts[c.filter] }))}
      />

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-card ring-1 ring-border">
          <EmptyState icon={<OrdersIcon />} title={filter === "active" ? "Aucune commande en cours" : "Aucune commande"}>
            Les nouvelles commandes apparaissent ici automatiquement.
          </EmptyState>
        </div>
      ) : filter === "active" ? (
        <StagedQueue orders={orders} />
      ) : (
        <OrderGrid orders={orders} />
      )}
    </AdminPage>
  );
}

/**
 * Active orders by stage, oldest first in each (the next one to handle leads); pending
 * orders that were most likely never sent sink to the end of theirs.
 */
function StagedQueue({ orders }: { orders: OrderRow[] }) {
  const byAge = [...orders].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return (
    <div className="space-y-8">
      {ACTIVE_STATUSES.map((status) => {
        const stage = byAge.filter((o) => o.status === status);
        if (!stage.length) return null;
        if (status === "PENDING") stage.sort((a, b) => Number(isStalePending(a)) - Number(isStalePending(b)));
        return (
          <section key={status} aria-labelledby={`stage-${status}`} className="space-y-3">
            <h2 id={`stage-${status}`} className="flex items-center gap-2 text-base font-bold">
              {STAGE_TITLES[status]}
              <span className="rounded-full bg-card px-2 py-0.5 text-xs font-bold tabular-nums ring-1 ring-border">{stage.length}</span>
            </h2>
            <OrderGrid orders={stage} />
          </section>
        );
      })}
    </div>
  );
}

function OrderGrid({ orders }: { orders: OrderRow[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {orders.map((o) => (
        <li key={o.id}>
          <OrderQueueCard order={o} />
        </li>
      ))}
    </ul>
  );
}

function StatTile({ label, value, href, highlight = false }: { label: string; value: number | string; href?: string; highlight?: boolean }) {
  const body = (
    <>
      <p className={cn("text-sm font-medium", highlight ? "text-amber-800" : "text-muted-foreground")}>{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{value}</p>
    </>
  );
  const className = cn(
    "block rounded-2xl p-4 shadow-sm ring-1 transition",
    highlight ? "bg-amber-50 ring-amber-200" : "bg-card ring-border",
    href && "hover:shadow-md",
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
