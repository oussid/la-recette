import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertIcon } from "@/components/icons";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { RESTAURANT } from "@/lib/restaurant";
import { getCurrentUser } from "@/server/auth/session";
import { checkoutMode } from "@/server/services/orders";

export const metadata: Metadata = { title: "Commande" };

/** Guest checkout: no sign-in. The order is saved, then reaches the restaurant through the WhatsApp bot or a wa.me message. */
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
  await connection(); // the WhatsApp settings are read at request time, not baked in at build
  const mode = checkoutMode();
  if (!mode) {
    return (
      <EmptyState
        tone="destructive"
        icon={<AlertIcon />}
        title="Commande en ligne indisponible"
        action={
          <Button asChild variant="secondary" size="lg">
            <Link href="/">Retour à la carte</Link>
          </Button>
        }
      >
        La commande en ligne n&apos;est pas disponible pour le moment. Merci d&apos;appeler le restaurant.
      </EmptyState>
    );
  }
  const user = await getCurrentUser();
  return <CheckoutForm mode={mode} defaultName={user?.name ?? ""} />;
}
