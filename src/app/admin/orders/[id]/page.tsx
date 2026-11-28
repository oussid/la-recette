import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/action-button";
import { OrderView } from "@/components/order-view";
import { nextStatuses, STATUS_ACTIONS } from "@/lib/order-status";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { updateOrderStatusAction } from "@/server/actions/admin";
import { getOrderAdmin } from "@/server/services/orders";

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const order = await loadForEdit(await resolveEditId(params), getOrderAdmin);
  if (!order) notFound();
  return (
    <div className="space-y-3">
      <Link href="/admin/orders" className="text-sm text-neutral-500">← Commandes</Link>
      <h1>Commande n°{order.number}</h1>
      <OrderView order={order} />
      <div className="flex flex-wrap gap-2">
        {nextStatuses(order.status, order.fulfilment).map((s) => (
          <ActionButton
            key={s}
            action={updateOrderStatusAction}
            input={{ id: order.id, status: s }}
            variant={s === "CANCELLED" ? "danger" : "primary"}
            confirm={s === "CANCELLED" ? "Annuler cette commande ?" : undefined}
          >
            {STATUS_ACTIONS[s]}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
