import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { CartSkeleton, CartView } from "@/components/shop/cart-view";
import { getI18n, pageTitle } from "@/i18n/server";
import { orderingBlock, RESTAURANT } from "@/lib/restaurant";
import { getStoreSettings } from "@/server/services/settings";

export const generateMetadata = pageTitle("cart");

export default async function CartPage() {
  const { t } = await getI18n();
  return (
    <PageShell title={t("nav.cart")} subtitle={RESTAURANT.name} back={{ href: "/", label: t("nav.backToMenu") }}>
      <Suspense fallback={<CartSkeleton />}>
        <Cart />
      </Suspense>
    </PageShell>
  );
}

async function Cart() {
  const [settings, i18n] = await Promise.all([getStoreSettings(), getI18n()]);
  return <CartView settings={settings} blocked={orderingBlock(settings, new Date(), i18n)} />;
}
