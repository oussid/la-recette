import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { CartView } from "@/components/shop/cart-view";
import { RESTAURANT } from "@/lib/restaurant";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <PageShell title="Panier" subtitle={`${RESTAURANT.name} · ${RESTAURANT.eta}`} back={{ href: "/", label: "Retour à la carte" }}>
      <CartView />
    </PageShell>
  );
}
