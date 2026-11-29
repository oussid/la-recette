"use client";

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";
import { formatFee } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

/** An amount in MAD, or a placeholder while it is being quoted. */
export function Price({ value, className }: { value: number | null | undefined; className?: string }) {
  const { money } = useI18n();
  if (value == null) return <Skeleton className="inline-block h-[1em] w-16 align-middle" />;
  return <span className={cn("whitespace-nowrap tabular-nums", className)}>{money(value)}</span>;
}

/**
 * One line of an order, in the cart, the checkout recap and the order detail: a leading
 * tile (photo or quantity), the name with its choices underneath, and a trailing price or
 * control. `children` adds to the body, under the choices. Render inside a `<ul>`.
 */
export function LineItem({
  lead,
  name,
  details = [],
  error,
  end,
  children,
}: {
  lead: ReactNode;
  name: string;
  details?: string[];
  /** Why the line can't be ordered any more; replaces `children`. */
  error?: string;
  end?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3.5 py-4">
      {lead}
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{name}</p>
        <LineDetails lines={details} />
        {error ? <p className="mt-1.5 text-sm font-medium text-destructive">{error}</p> : children}
      </div>
      {end && <div className="shrink-0">{end}</div>}
    </li>
  );
}

/** A line's choices, one per row, muted. */
export function LineDetails({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-sm leading-snug text-muted-foreground">
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  );
}

/** "2×" tile leading a line where there is no photo to show. */
export function QuantityTag({ quantity }: { quantity: number }) {
  return (
    <span className="grid h-8 min-w-9 shrink-0 place-items-center rounded-lg bg-muted px-1.5 text-sm font-bold tabular-nums">
      {quantity}×
    </span>
  );
}

/**
 * Subtotal, delivery fee and total. Leave `deliveryFee` out when there is none to charge
 * (pickup); a `null` subtotal is still being quoted and shows as a placeholder.
 */
export function OrderTotals({ subtotal, deliveryFee }: { subtotal: number | null; deliveryFee?: number }) {
  const i18n = useI18n();
  const { t } = i18n;
  const total = subtotal == null ? null : subtotal + (deliveryFee ?? 0);
  return (
    <dl className="space-y-2.5 text-sm">
      <TotalsRow label={t("cart.subtotal")}>
        <Price value={subtotal} />
      </TotalsRow>
      {deliveryFee !== undefined && <TotalsRow label={t("cart.deliveryFee")}>{formatFee(deliveryFee, i18n)}</TotalsRow>}
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-lg font-bold">
        <dt>{t("cart.total")}</dt>
        <dd>
          <Price value={total} />
        </dd>
      </div>
    </dl>
  );
}

function TotalsRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}
