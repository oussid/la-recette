import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionButton } from "@/components/action-button";
import { OrderView } from "@/components/order-view";
import { CUSTOMER_CANCELLABLE } from "@/lib/order-status";
import { cancelOrderAction } from "@/server/actions/shop";
import { requireUser } from "@/server/auth/session";
import { getMyOrder } from "@/server/services/orders";

export default async function MyOrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/orders/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await getMyOrder(user, id);
  if (!order) notFound();
  return (
    <div className="space-y-3">
      <h1>Commande n°{order.number}</h1>
      <OrderView order={order} />
      {CUSTOMER_CANCELLABLE.includes(order.status) && (
        <ActionButton action={cancelOrderAction} input={{ id: order.id }} variant="danger" confirm="Annuler cette commande ?">
          Annuler la commande
        </ActionButton>
      )}
    </div>
  );
}
