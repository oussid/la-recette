import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { ReceiptIcon } from "@/components/icons";
import { HeaderActions } from "@/components/layout/header-actions";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { OrderList } from "@/components/order-list";
import { EmptyState } from "@/components/empty-state";
import { Section } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { ACTIVE_STATUSES, isStalePending } from "@/lib/order-status";
import { requireUser } from "@/server/auth/session";
import { listMyOrders } from "@/server/services/orders";

export const metadata: Metadata = { title: "Mes commandes" };

export default function MyOrdersPage() {
  return (
    <PageShell title="Mes commandes" back={{ href: "/", label: "Retour à la carte" }} end={<HeaderActions />}>
      <Suspense fallback={<PageBodySkeleton label="Chargement des commandes" />}>
        <MyOrders />
      </Suspense>
    </PageShell>
  );
}

async function MyOrders() {
  const user = await requireUser("/orders");
  const orders = await listMyOrders(user);
  await connection(); // relative times and staleness are computed per request

  if (!orders.length) {
    return (
      <EmptyState
        icon={<ReceiptIcon />}
        title="Aucune commande pour l'instant"
        action={
          <Button asChild size="lg">
            <Link href="/">Découvrir la carte</Link>
          </Button>
        }
      >
        Vos commandes apparaîtront ici, avec leur suivi en direct.
      </EmptyState>
    );
  }

  // A pending order nobody sent is history, not something to wait for.
  const ongoing = orders.filter((o) => ACTIVE_STATUSES.includes(o.status) && !isStalePending(o));
  const past = orders.filter((o) => !ongoing.includes(o));
  return (
    <>
      {ongoing.length > 0 && (
        <>
          <AutoRefresh />
          <Section title="En cours">
            <OrderList orders={ongoing} hrefBase="/orders" />
          </Section>
        </>
      )}
      {past.length > 0 && (
        <Section title="Historique">
          <OrderList orders={past} hrefBase="/orders" />
        </Section>
      )}
    </>
  );
}
