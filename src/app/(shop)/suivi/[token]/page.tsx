import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { AutoRefresh } from "@/components/auto-refresh";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { OrderView } from "@/components/order-view";
import { OrderTracker } from "@/components/shop/order-tracker";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE } from "@/lib/order-status";
import { trackingToken } from "@/lib/validators/cart";
import { cancelTrackedOrderAction } from "@/server/actions/shop";
import { followLink, getTrackedOrder } from "@/server/services/orders";

// The link carries a secret: keep it out of search engines.
export const metadata: Metadata = { title: "Suivi de commande", robots: { index: false, follow: false } };

/**
 * Guest order tracking, from the link shown after checkout and sent in WhatsApp updates.
 * No account needed: the random token in the URL is the authorisation.
 */
export default function TrackedOrderPage({ params }: PageProps<"/suivi/[token]">) {
  return (
    <PageShell title="Suivi de commande" back={{ href: "/", label: "Retour à la carte" }}>
      <Suspense fallback={<PageBodySkeleton label="Chargement de la commande" />}>
        <TrackedOrder params={params} />
      </Suspense>
    </PageShell>
  );
}

async function TrackedOrder({ params }: { params: PageProps<"/suivi/[token]">["params"] }) {
  const { token } = await params;
  if (!trackingToken.safeParse(token).success) notFound();
  const order = await getTrackedOrder(token);
  if (!order) notFound();

  return (
    <>
      {ACTIVE_STATUSES.includes(order.status) && <AutoRefresh />}
      <OrderTracker order={order} followUrl={followLink(order)} />
      <OrderView order={order} />
      {CUSTOMER_CANCELLABLE.includes(order.status) && (
        <div className="flex justify-center pt-10">
          <ActionButton
            action={cancelTrackedOrderAction}
            input={{ token }}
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
