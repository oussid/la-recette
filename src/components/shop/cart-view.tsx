"use client";

import type { ReactNode } from "react";
import { DiscountedPrice } from "@/components/discounted-price";
import { EmptyState } from "@/components/empty-state";
import { AlertIcon, BagIcon, ClockIcon, PlusIcon } from "@/components/icons";
import { ItemThumb } from "@/components/menu/item-thumb";
import { LineItem, OrderTotals, Price } from "@/components/order-summary";
import { BottomBar, Section } from "@/components/page-parts";
import { Stepper } from "@/components/stepper";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { cart, cartCount, type StoredLine } from "@/lib/cart-store";
import { deliveryShortfall, offeredFulfilments, type FulfilmentSettings, type OrderingBlock } from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/lib/use-hydrated";
import { MAX_LINE_QUANTITY } from "@/lib/validators/cart";
import type { CartQuote } from "@/server/services/cart-pricing";
import { lineLabel, useCartQuote } from "./use-cart-quote";

/** Lines whose photos may be visible on first paint: loaded eagerly for LCP. */
const ABOVE_THE_FOLD_LINES = 3;

/**
 * The cart: editable lines with their quoted prices, the totals and the way to checkout.
 * While the restaurant isn't taking orders (`blocked`), it says so and holds the cart.
 */
export function CartView({ settings, blocked }: { settings: FulfilmentSettings; blocked: OrderingBlock | null }) {
  const { t, money } = useI18n();
  const hydrated = useHydrated();
  const { lines, quote, lineQuote, pending, error } = useCartQuote();

  if (!hydrated) return <CartSkeleton />;
  if (!lines.length) return <EmptyCart>{t("cart.emptyHint")}</EmptyCart>;

  // Checkout starts on the first way offered: the cart previews its fee.
  const fulfilment = offeredFulfilments(settings)[0];
  const previewFee = fulfilment === "delivery" ? settings.deliveryFee : undefined;
  const shortfall = quote ? deliveryShortfall(settings, "delivery", quote.subtotal) : 0;
  // Short of the delivery minimum only holds the cart when there's no pickup to fall back on.
  const tooSmall = shortfall > 0 && !settings.pickupEnabled;
  const unavailable = quote !== null && !quote.valid;
  const canOrder = !blocked && !unavailable && !tooSmall;
  const dim = cn("transition-opacity", pending && "opacity-50");
  return (
    <>
      {blocked && (
        <Alert variant="warning" className="mt-6">
          <ClockIcon />
          <AlertTitle>{blocked.title}</AlertTitle>
          <AlertDescription>
            {blocked.message} {t("cart.waiting")}
          </AlertDescription>
        </Alert>
      )}

      <Section title={t("cart.yourOrder")} aside={t("common.items", { count: cartCount(lines) })}>
        <ul className="divide-y divide-border">
          {lines.map((line, i) => (
            <CartLine key={line.key} line={line} quoted={lineQuote(line.key)} priceClass={dim} eager={i < ABOVE_THE_FOLD_LINES} />
          ))}
        </ul>
        <Link
          href="/"
          className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-full pe-3 font-semibold transition-colors hover:text-muted-foreground"
        >
          <span className="grid size-8 place-items-center rounded-full bg-muted">
            <PlusIcon className="size-4" />
          </span>
          {t("cart.addItems")}
        </Link>
      </Section>

      <Section title={t("cart.summary")}>
        <Card className={dim}>
          <CardContent>
            <OrderTotals subtotal={quote?.subtotal ?? null} deliveryFee={previewFee} />
            {settings.deliveryEnabled && shortfall > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                {t(settings.pickupEnabled ? "cart.deliveryMinimumOrPickup" : "cart.deliveryMinimum", {
                  minimum: money(settings.deliveryMinimum),
                  missing: money(shortfall),
                })}
              </p>
            )}
          </CardContent>
        </Card>
      </Section>

      {(error || unavailable) && (
        <Alert variant="destructive" className="mt-6">
          <AlertIcon />
          <AlertDescription>{error ?? t("cart.unavailable")}</AlertDescription>
        </Alert>
      )}

      <BottomBar>
        {!canOrder ? (
          <Button size="lg" disabled>
            {t("cart.order")}
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href="/checkout">
              <span className="flex-1 text-start">{t("cart.order")}</span>
              <Price value={quote && quote.subtotal + (previewFee ?? 0)} className={dim} />
            </Link>
          </Button>
        )}
      </BottomBar>
    </>
  );
}

export function EmptyCart({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <EmptyState
      icon={<BagIcon />}
      title={t("cart.empty")}
      action={
        <Button asChild size="lg">
          <Link href="/">{t("nav.seeMenu")}</Link>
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
  const i18n = useI18n();
  const error = quoted && !quoted.ok ? quoted.error : undefined;
  const { name, details } = lineLabel(line, quoted, i18n);
  return (
    <LineItem
      lead={<ItemThumb imagePublicId={line.imagePublicId} px={64} eager={eager} dimmed={!!error} className="size-16 rounded-xl" />}
      name={name}
      details={details}
      error={error}
      end={
        // Centred on the photo beside it.
        <div className="flex h-16 items-center">
          <Stepper value={line.quantity} max={MAX_LINE_QUANTITY} onChange={(q) => cart.setQuantity(line.key, q)} label={name} />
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

export function CartSkeleton() {
  const { t } = useI18n();
  return (
    <div aria-busy aria-label={t("cart.loading")} className="pt-8">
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
