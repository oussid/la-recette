import type { ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/page";
import { hasMoves, OrderActionsBar, OrderActionsCard } from "@/components/admin/orders/order-actions";
import { OrderSteps } from "@/components/admin/orders/order-steps";
import { AutoRefresh } from "@/components/auto-refresh";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { OrderHandoverCard, OrderItemsCard, OrderTotalsCard } from "@/components/order-view";
import { localize } from "@/i18n/content";
import { getI18n, pageTitle } from "@/i18n/server";
import { unitCount } from "@/lib/order-lines";
import { ACTIVE_STATUSES } from "@/lib/order-status";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getOrderAdmin } from "@/server/services/orders";

export const generateMetadata = pageTitle("adminOrder");

export default async function AdminOrderPage({ params }: PageProps<"/[lang]/admin/orders/[id]">) {
  const [found, { t, messages, timeAgo, locale }] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getOrderAdmin)),
    getI18n(),
  ]);
  if (!found) notFound();
  await connection(); // "il y a 5 minutes" is computed per request
  const order = localize(found, locale);
  const actionable = hasMoves(order);
  const fulfilment = messages.orders.fulfilment[order.fulfilment];

  return (
    <AdminPage
      back={{ href: "/admin/orders", label: messages.admin.nav.sections.orders }}
      title={t("orders.title", { number: order.number })}
      badge={<OrderStatusBadge status={order.status} />}
      description={`${fulfilment} · ${order.customerName} · ${timeAgo(order.createdAt)}`}
    >
      {/* Someone else may move the order on from another screen. */}
      {ACTIVE_STATUSES.includes(order.status) && <AutoRefresh />}
      <OrderSteps status={order.status} fulfilment={order.fulfilment} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Block title={t("orders.items")} aside={t("common.items", { count: unitCount(order) })}>
            <OrderItemsCard order={order} audience="staff" />
          </Block>
          <Block title={t("cart.summary")}>
            <OrderTotalsCard order={order} />
          </Block>
        </div>
        <div className="space-y-6 lg:sticky lg:top-10">
          {actionable && (
            <div className="hidden lg:block">
              <OrderActionsCard order={order} />
            </div>
          )}
          <Block title={fulfilment}>
            <OrderHandoverCard order={order} callable />
          </Block>
        </div>
      </div>

      {actionable && <OrderActionsBar order={order} />}
    </AdminPage>
  );
}

function Block({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {aside && <span className="text-sm text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  );
}
