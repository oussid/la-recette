import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/action-button";
import { AutoRefresh } from "@/components/auto-refresh";
import { HeaderActions } from "@/components/layout/header-actions";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { OrderView } from "@/components/order-view";
import { OrderTracker } from "@/components/shop/order-tracker";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE } from "@/lib/order-status";
import { cancelOrderAction } from "@/server/actions/shop";
import { requireUser } from "@/server/auth/session";
import { getMyOrder } from "@/server/services/orders";
import { getStoreSettings } from "@/server/services/settings";

type Params = PageProps<"/orders/[id]">["params"];

export const metadata: Metadata = { title: "Suivi de commande" };

export default function MyOrderPage({ params }: { params: Params }) {
  return (
    <PageShell title="Suivi de commande" back={{ href: "/orders", label: "Mes commandes" }} end={<HeaderActions />}>
      <Suspense fallback={<PageBodySkeleton label="Chargement de la commande" />}>
        <MyOrder params={params} />
      </Suspense>
    </PageShell>
  );
}

async function MyOrder({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser(`/orders/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const [order, settings] = await Promise.all([getMyOrder(user, id), getStoreSettings()]);
  if (!order) notFound();

  return (
    <>
      {ACTIVE_STATUSES.includes(order.status) && <AutoRefresh />}
      <OrderTracker order={order} eta={settings.deliveryEta} />
      <OrderView order={order} />
      {CUSTOMER_CANCELLABLE.includes(order.status) && (
        <div className="flex justify-center pt-10">
          <ActionButton
            action={cancelOrderAction}
            input={{ id: order.id }}
            variant="destructive"
            success="Commande annulée"
            confirm={{
              title: "Annuler cette commande ?",
              description: "Le restaurant ne la préparera pas. Vous pourrez en passer une nouvelle à tout moment.",
              confirmLabel: "Annuler la commande",
            }}
          >
            Annuler la commande
          </ActionButton>
        </div>
      )}
    </>
  );
}
