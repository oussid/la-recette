import { Suspense } from "react";
import { AlertIcon } from "@/components/icons";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { orderingBlock, RESTAURANT } from "@/lib/restaurant";
import { getCurrentUser } from "@/server/auth/session";
import { getStoreSettings } from "@/server/services/settings";

export const generateMetadata = pageTitle("checkout");

/** Guest checkout: no sign-in, the order is saved then sent to the restaurant over WhatsApp. */
export default async function CheckoutPage() {
  const { t } = await getI18n();
  return (
    <PageShell title={t("checkout.title")} subtitle={RESTAURANT.name} back={{ href: "/cart", label: t("cart.backToCart") }}>
      <Suspense fallback={<PageBodySkeleton label={t("checkout.loading")} />}>
        <Checkout />
      </Suspense>
    </PageShell>
  );
}

async function Checkout() {
  const [settings, i18n] = await Promise.all([getStoreSettings(), getI18n()]);
  const { t } = i18n;
  const blocked = orderingBlock(settings, new Date(), i18n);
  if (blocked) {
    return (
      <EmptyState
        tone="destructive"
        icon={<AlertIcon />}
        title={blocked.title}
        action={
          <Button asChild variant="secondary" size="lg">
            <Link href="/">{t("nav.backToMenu")}</Link>
          </Button>
        }
      >
        {blocked.message} {t("cart.kept")}
      </EmptyState>
    );
  }
  const user = await getCurrentUser();
  return <CheckoutForm defaultName={user?.name ?? ""} settings={settings} />;
}
