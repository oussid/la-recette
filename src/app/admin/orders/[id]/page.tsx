import { ActionButton } from "@/components/action-button";
import { OrderView } from "@/components/order-view";
import { nextStatuses } from "@/lib/order-status";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { updateOrderStatusAction } from "@/server/actions/admin";
import { getOrderAdmin } from "@/server/services/orders";
import { notFound } from "next/navigation";

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const order = await loadForEdit(await resolveEditId(params), getOrderAdmin);
  if (!order) notFound();
  return (
    <div className="space-y-3">
      <h1>Order #{order.id.slice(0, 8)}</h1>
      <OrderView order={order} />
      <div className="flex flex-wrap gap-2">
        {nextStatuses(order.status, order.fulfilment).map((s) => (
          <ActionButton
            key={s}
            action={updateOrderStatusAction}
            input={{ id: order.id, status: s }}
            variant={s === "CANCELLED" ? "danger" : "primary"}
            confirm={s === "CANCELLED" ? "Cancel this order?" : undefined}
          >
            → {s}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
