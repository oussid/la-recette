import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/action-button";
import { ChevronLeftIcon } from "@/components/icons";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { OrderView } from "@/components/order-view";
import { nextStatuses, STATUS_ACTIONS, STATUS_LABELS } from "@/lib/order-status";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { updateOrderStatusAction } from "@/server/actions/admin";
import { getOrderAdmin } from "@/server/services/orders";

const CANCEL_CONFIRMATION = {
  title: "Annuler cette commande ?",
  description: "Le client verra sa commande annulée. Pensez à le prévenir sur WhatsApp.",
  confirmLabel: "Annuler la commande",
};

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const order = await loadForEdit(await resolveEditId(params), getOrderAdmin);
  if (!order) notFound();
  return (
    <div className="space-y-3">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" />
        Commandes
      </Link>
      <div className="flex items-center gap-3">
        <h1>Commande n°{order.number}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <OrderView order={order} />
      <div className="flex flex-wrap gap-2 pt-6">
        {nextStatuses(order.status, order.fulfilment).map((s) => (
          <ActionButton
            key={s}
            action={updateOrderStatusAction}
            input={{ id: order.id, status: s }}
            variant={s === "CANCELLED" ? "destructive" : "default"}
            success={`Commande n°${order.number} : ${STATUS_LABELS[s].toLowerCase()}`}
            confirm={s === "CANCELLED" ? CANCEL_CONFIRMATION : undefined}
          >
            {STATUS_ACTIONS[s]}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
