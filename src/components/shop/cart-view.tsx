"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DiscountedPrice } from "@/components/discounted-price";
import { EmptyState } from "@/components/empty-state";
import { AlertIcon, BagIcon, PlusIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { LineItem, OrderTotals, Price } from "@/components/order-summary";
import { BottomBar, Section } from "@/components/page-parts";
import { Stepper } from "@/components/stepper";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cart, cartCount, type StoredLine } from "@/lib/cart-store";
import { deliveryFeeFor } from "@/lib/restaurant";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import { MAX_LINE_QUANTITY } from "@/lib/validators/cart";
import type { CartQuote } from "@/server/services/cart-pricing";
import { useCartQuote } from "./use-cart-quote";

/** Lines whose photos may be visible on first paint: loaded eagerly for LCP. */
const ABOVE_THE_FOLD_LINES = 3;

/** Checkout starts on delivery, so the cart previews that fee. */
const PREVIEW_FEE = deliveryFeeFor("delivery");

/** The cart: editable lines with their quoted prices, the totals and the way to checkout. */
export function CartView() {
  const hydrated = useHydrated();
  const { lines, quote, lineQuote, pending, error } = useCartQuote();

  if (!hydrated) return <CartSkeleton />;
  if (!lines.length) return <EmptyCart>Ajoutez des plats depuis la carte : ils vous attendront ici.</EmptyCart>;

  const blocked = quote !== null && !quote.valid;
  const dim = cn("transition-opacity", pending && "opacity-50");
  return (
    <>
      <Section title="Votre commande" aside={plural(cartCount(lines), "article")}>
        <ul className="divide-y divide-border">
          {lines.map((line, i) => (
            <CartLine key={line.key} line={line} quoted={lineQuote(line.key)} priceClass={dim} eager={i < ABOVE_THE_FOLD_LINES} />
          ))}
        </ul>
        <Link
          href="/"
          className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-full pr-3 font-semibold transition-colors hover:text-muted-foreground"
        >
          <span className="grid size-8 place-items-center rounded-full bg-muted">
            <PlusIcon className="size-4" />
          </span>
          Ajouter des articles
        </Link>
      </Section>

      <Section title="Récapitulatif">
        <Card className={dim}>
          <CardContent>
            <OrderTotals subtotal={quote?.subtotal ?? null} deliveryFee={PREVIEW_FEE} />
          </CardContent>
        </Card>
      </Section>

      {(error || blocked) && (
        <Alert variant="destructive" className="mt-6">
          <AlertIcon />
          <AlertDescription>{error ?? "Certains articles ne sont plus disponibles. Retirez-les du panier pour continuer."}</AlertDescription>
        </Alert>
      )}

      <BottomBar>
        {blocked ? (
          <Button size="lg" disabled>
            Commander
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href="/checkout">
              <span className="flex-1 text-left">Commander</span>
              <Price value={quote && quote.subtotal + PREVIEW_FEE} className={dim} />
            </Link>
          </Button>
        )}
      </BottomBar>
    </>
  );
}

export function EmptyCart({ children }: { children: ReactNode }) {
  return (
    <EmptyState
      icon={<BagIcon />}
      title="Votre panier est vide"
      action={
        <Button asChild size="lg">
          <Link href="/">Voir la carte</Link>
        </Button>
      }
    >
      {children}
    </EmptyState>
  );
}

function CartLine({
  line,
  quoted,
  priceClass,
  eager,
}: {
  line: StoredLine;
  quoted?: CartQuote["lines"][number];
  priceClass: string;
  eager: boolean;
}) {
  const error = quoted && !quoted.ok ? quoted.error : undefined;
  return (
    <LineItem
      lead={<ItemThumb imagePublicId={line.imagePublicId} px={64} eager={eager} dimmed={!!error} className="size-16 rounded-xl" />}
      name={line.name}
      details={line.summary}
      error={error}
      end={
        // Centred on the photo beside it.
        <div className="flex h-16 items-center">
          <Stepper value={line.quantity} max={MAX_LINE_QUANTITY} onChange={(q) => cart.setQuantity(line.key, q)} label={line.name} />
        </div>
      }
    >
      <p className={cn("mt-1.5 text-sm font-semibold", priceClass)}>
        {quoted?.ok ? (
          <DiscountedPrice price={quoted.line.lineTotal} original={quoted.line.originalUnitPrice * quoted.line.quantity} />
        ) : (
          <Price value={null} />
        )}
      </p>
    </LineItem>
  );
}

function CartSkeleton() {
  return (
    <div aria-busy aria-label="Chargement du panier" className="pt-8">
      <Skeleton className="mb-3 h-6 w-44 rounded-md" />
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="flex items-center gap-3.5 py-4">
          <Skeleton className="size-16 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5 rounded-md" />
            <Skeleton className="h-3 w-2/5 rounded-md" />
          </div>
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}
