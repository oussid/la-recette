import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { CartSkeleton, CartView } from "@/components/shop/cart-view";
import { orderingBlock, RESTAURANT } from "@/lib/restaurant";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <PageShell title="Panier" subtitle={RESTAURANT.name} back={{ href: "/", label: "Retour à la carte" }}>
      <Suspense fallback={<CartSkeleton />}>
        <Cart />
      </Suspense>
    </PageShell>
  );
}

async function Cart() {
  const settings = await getStoreSettings();
  return <CartView settings={settings} blocked={orderingBlock(settings, new Date())} />;
}
