import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertIcon } from "@/components/icons";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { orderingBlock, RESTAURANT } from "@/lib/restaurant";
import { getCurrentUser } from "@/server/auth/session";
import { getStoreSettings } from "@/server/services/settings";

export const metadata: Metadata = { title: "Commande" };

/** Guest checkout: no sign-in, the order is saved then sent to the restaurant over WhatsApp. */
export default function CheckoutPage() {
  return (
    <PageShell title="Finaliser la commande" subtitle={RESTAURANT.name} back={{ href: "/cart", label: "Retour au panier" }}>
      <Suspense fallback={<PageBodySkeleton label="Chargement de la commande" />}>
        <Checkout />
      </Suspense>
    </PageShell>
  );
}

async function Checkout() {
  const settings = await getStoreSettings();
  const blocked = orderingBlock(settings, new Date());
  if (blocked) {
    return (
      <EmptyState
        tone="destructive"
        icon={<AlertIcon />}
        title={blocked.title}
        action={
          <Button asChild variant="secondary" size="lg">
            <Link href="/">Retour à la carte</Link>
          </Button>
        }
      >
        {blocked.message} Votre panier reste enregistré.
      </EmptyState>
    );
  }
  const user = await getCurrentUser();
  return <CheckoutForm defaultName={user?.name ?? ""} settings={settings} />;
}
