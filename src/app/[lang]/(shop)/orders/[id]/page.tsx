import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/action-button";
import { AutoRefresh } from "@/components/auto-refresh";
import { HeaderActions } from "@/components/layout/header-actions";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { OrderView } from "@/components/order-view";
import { OrderTracker } from "@/components/shop/order-tracker";
import { localize } from "@/i18n/content";
import { getI18n, pageTitle } from "@/i18n/server";
import { ACTIVE_STATUSES, CUSTOMER_CANCELLABLE } from "@/lib/order-status";
import { cancelOrderAction } from "@/server/actions/shop";
import { requireUser } from "@/server/auth/session";
import { getMyOrder } from "@/server/services/orders";
import { getStoreSettings } from "@/server/services/settings";

type Params = PageProps<"/[lang]/orders/[id]">["params"];

export const generateMetadata = pageTitle("orderTracking");

export default async function MyOrderPage({ params }: { params: Params }) {
  const { t } = await getI18n();
  return (
    <PageShell title={t("meta.titles.orderTracking")} back={{ href: "/orders", label: t("nav.myOrders") }} end={<HeaderActions />}>
      <Suspense fallback={<PageBodySkeleton label={t("checkout.loading")} />}>
        <MyOrder params={params} />
      </Suspense>
    </PageShell>
  );
}

async function MyOrder({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser(`/orders/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const [found, settings, { t, locale }] = await Promise.all([getMyOrder(user, id), getStoreSettings(), getI18n()]);
  if (!found) notFound();
  const order = localize(found, locale);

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
            success={t("orders.cancelled")}
            confirm={{
              title: t("orders.cancelConfirm.title"),
              description: t("orders.cancelConfirm.description"),
              confirmLabel: t("orders.cancel"),
            }}
          >
            {t("orders.cancel")}
          </ActionButton>
        </div>
      )}
    </>
  );
}
