import { connection } from "next/server";
import { AdminPage } from "@/components/admin/page";
import { OrderQueueCard } from "@/components/admin/orders/order-queue-card";
import { AutoRefresh } from "@/components/auto-refresh";
import { ChipStrip } from "@/components/chip-strip";
import { EmptyState } from "@/components/empty-state";
import { AlertIcon, ClockIcon, OrdersIcon } from "@/components/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Messages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { ACTIVE_STATUSES, isStalePending, ORDER_STATUSES } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { orderingBlock } from "@/lib/restaurant";
import { getOrderStatsAdmin, listOrdersAdmin, type OrderFilter, type OrderRow } from "@/server/services/orders";
import { getStoreSettings } from "@/server/services/settings";

export const generateMetadata = pageTitle("adminOrders");

const FILTERS: readonly OrderFilter[] = ["active", ...ORDER_STATUSES, "all"];

/** The filters offered as chips (labels in `messages.admin.orders.chips`); the active stages already have their own section in "En cours". */
const CHIPS = ["active", "PENDING", "COMPLETED", "CANCELLED", "all"] as const satisfies readonly OrderFilter[];

/** Section titles of the "En cours" view, one per stage, in the order orders move through them. */
type Stages = Messages["admin"]["orders"]["stages"];

const hrefFor = (f: OrderFilter) => (f === "active" ? "/admin/orders" : `/admin/orders?status=${f}`);

export default async function AdminOrdersPage({ searchParams }: PageProps<"/[lang]/admin/orders">) {
  const raw = (await searchParams).status;
  const filter = FILTERS.find((f) => f === raw) ?? "active";
  const [orders, stats, settings, i18n] = await Promise.all([listOrdersAdmin(filter), getOrderStatsAdmin(), getStoreSettings(), getI18n()]);
  const { t, messages } = i18n;
  await connection(); // relative times, staleness and opening hours are computed per request
  const blocked = orderingBlock(settings, new Date(), i18n);

  const pending = stats.queue.PENDING ?? 0;
  const activeCount = ACTIVE_STATUSES.reduce((n, s) => n + (stats.queue[s] ?? 0), 0);
  const counts: Partial<Record<OrderFilter, number>> = { active: activeCount, PENDING: pending };

  return (
    <AdminPage
      title={t("meta.titles.adminOrders")}
      description={
        <span className="inline-flex items-center gap-2 text-sm">
          <span aria-hidden className="size-2 animate-pulse rounded-full bg-green-500 motion-reduce:animate-none" />
          {t("admin.orders.autoRefresh")}
        </span>
      }
    >
      <AutoRefresh />

      {blocked && (
        <Alert>
          <ClockIcon />
          <AlertTitle>{blocked.title}</AlertTitle>
          <AlertDescription>
            {t("admin.orders.closedHint")}{" "}
            <Link href="/admin/settings" className="font-semibold underline underline-offset-2">
              {t("admin.orders.openSettings")}
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label={t("admin.orders.stats.pending")} value={pending} href={pending ? hrefFor("PENDING") : undefined} highlight={pending > 0} />
        <StatTile label={t("admin.orders.stats.active")} value={activeCount} />
        <StatTile label={t("admin.orders.stats.today")} value={stats.todayOrders} />
        <StatTile label={t("admin.orders.stats.revenue")} value={i18n.money(stats.todayRevenue)} />
      </div>

      {pending > 0 && filter !== "COMPLETED" && filter !== "CANCELLED" && (
        <Alert variant="warning">
          <AlertIcon />
          <AlertTitle>{t("admin.orders.pendingTitle", { count: pending })}</AlertTitle>
          <AlertDescription>{t("admin.orders.pendingHint")}</AlertDescription>
        </Alert>
      )}

      <ChipStrip
        label={t("admin.orders.filter")}
        chips={CHIPS.map((c) => ({ href: hrefFor(c), label: messages.admin.orders.chips[c], active: c === filter, count: counts[c] }))}
      />

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-card ring-1 ring-border">
          <EmptyState icon={<OrdersIcon />} title={t(filter === "active" ? "admin.orders.noneActive" : "admin.orders.none")}>
            {t("admin.orders.noneHint")}
          </EmptyState>
        </div>
      ) : filter === "active" ? (
        <StagedQueue orders={orders} titles={messages.admin.orders.stages} />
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
function StagedQueue({ orders, titles }: { orders: OrderRow[]; titles: Stages }) {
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
              {titles[status as keyof Stages]}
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
