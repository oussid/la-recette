import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/page";
import { hasMoves, OrderActionsBar, OrderActionsCard } from "@/components/admin/orders/order-actions";
import { OrderSteps } from "@/components/admin/orders/order-steps";
import { AutoRefresh } from "@/components/auto-refresh";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { OrderHandoverCard, OrderItemsCard, OrderTotalsCard, unitCount } from "@/components/order-view";
import { timeAgo } from "@/lib/dates";
import { ACTIVE_STATUSES, FULFILMENT_LABELS } from "@/lib/order-status";
import { plural } from "@/lib/text";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getOrderAdmin } from "@/server/services/orders";

export const metadata: Metadata = { title: "Commande" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const order = await loadForEdit(await resolveEditId(params), getOrderAdmin);
  if (!order) notFound();
  await connection(); // "il y a 5 minutes" is computed per request
  const actionable = hasMoves(order);

  return (
    <AdminPage
      back={{ href: "/admin/orders", label: "Commandes" }}
      title={`Commande n°${order.number}`}
      badge={<OrderStatusBadge status={order.status} />}
      description={`${FULFILMENT_LABELS[order.fulfilment]} · ${order.customerName} · ${timeAgo(order.createdAt)}`}
    >
      {/* Someone else may move the order on from another screen. */}
      {ACTIVE_STATUSES.includes(order.status) && <AutoRefresh />}
      <OrderSteps status={order.status} fulfilment={order.fulfilment} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Block title="Articles" aside={plural(unitCount(order), "article")}>
            <OrderItemsCard order={order} />
          </Block>
          <Block title="Récapitulatif">
            <OrderTotalsCard order={order} />
          </Block>
        </div>
        <div className="space-y-6 lg:sticky lg:top-10">
          {actionable && (
            <div className="hidden lg:block">
              <OrderActionsCard order={order} />
            </div>
          )}
          <Block title={FULFILMENT_LABELS[order.fulfilment]}>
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
