import { formatDiscount, formatMAD } from "@/lib/money";
import { cn } from "@/lib/utils";

/** "−20 %" pill, in the brand colour: the reduction a deal gives. */
export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-brand px-2 py-0.5 text-xs font-bold whitespace-nowrap text-ink tabular-nums",
        className,
      )}
    >
      {formatDiscount(percent)}
    </span>
  );
}

/**
 * A reduced price: the price to pay, the original struck through, and optionally the
 * "−20 %" pill. Shows the price alone when there is nothing off. Sizes follow the
 * surrounding text, so the same component fits a menu row, a heading or a button.
 */
export function DiscountedPrice({
  price,
  original,
  percent,
  from = false,
  className,
}: {
  price: number;
  original: number;
  percent?: number;
  /** Prefix "dès": the cheapest of several prices. */
  from?: boolean;
  className?: string;
}) {
  const reduced = original > price;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums", className)}>
      {from && <span className="font-normal text-muted-foreground">dès</span>}
      <span className="whitespace-nowrap">{formatMAD(price)}</span>
      {reduced && (
        <s className="whitespace-nowrap text-[0.85em] font-normal text-muted-foreground decoration-1">
          <span className="sr-only">au lieu de </span>
          {formatMAD(original)}
        </s>
      )}
      {reduced && percent != null && <DiscountBadge percent={percent} className="self-center" />}
    </span>
  );
}
