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
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { ACTIVE_STATUSES, isStalePending } from "@/lib/order-status";
import { requireUser } from "@/server/auth/session";
import { listMyOrders } from "@/server/services/orders";

export const generateMetadata = pageTitle("myOrders");

export default async function MyOrdersPage() {
  const { t } = await getI18n();
  return (
    <PageShell title={t("nav.myOrders")} back={{ href: "/", label: t("nav.backToMenu") }} end={<HeaderActions />}>
      <Suspense fallback={<PageBodySkeleton label={t("orders.loadingList")} />}>
        <MyOrders />
      </Suspense>
    </PageShell>
  );
}

async function MyOrders() {
  const user = await requireUser("/orders");
  const [orders, { t }] = await Promise.all([listMyOrders(user), getI18n()]);
  await connection(); // relative times and staleness are computed per request

  if (!orders.length) {
    return (
      <EmptyState
        icon={<ReceiptIcon />}
        title={t("orders.emptyTitle")}
        action={
          <Button asChild size="lg">
            <Link href="/">{t("nav.discoverMenu")}</Link>
          </Button>
        }
      >
        {t("orders.emptyHint")}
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
          <Section title={t("orders.ongoing")}>
            <OrderList orders={ongoing} hrefBase="/orders" />
          </Section>
        </>
      )}
      {past.length > 0 && (
        <Section title={t("orders.history")}>
          <OrderList orders={past} hrefBase="/orders" />
        </Section>
      )}
    </>
  );
}
