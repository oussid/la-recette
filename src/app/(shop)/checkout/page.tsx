import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertIcon } from "@/components/icons";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { whatsappNumber } from "@/env";
import { RESTAURANT } from "@/lib/restaurant";
import { getCurrentUser } from "@/server/auth/session";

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
  await connection(); // WHATSAPP_NUMBER is read at request time, not baked in at build
  if (!whatsappNumber) {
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
  return <CheckoutForm defaultName={user?.name ?? ""} />;
}
