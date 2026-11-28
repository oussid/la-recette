"use client";

import { Button } from "@/components/ui";
import { formatMAD } from "@/lib/money";

/** Sticky bottom bar: quantity stepper + price + add button (mobile-first). */
export function AddToCartBar({
  quantity,
  setQuantity,
  unitPrice,
  error,
  onAdd,
}: {
  quantity: number;
  setQuantity: (q: number) => void;
  unitPrice: number | null;
  error: string | null;
  onAdd: () => void;
}) {
  return (
    <div className="sticky bottom-0 -mx-4 space-y-1 border-t bg-white p-4">
      {error && <p className="text-xs text-neutral-500">{error}</p>}
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</Button>
        <span>{quantity}</span>
        <Button variant="secondary" onClick={() => setQuantity(Math.min(20, quantity + 1))}>+</Button>
        <Button className="flex-1" disabled={unitPrice === null} onClick={onAdd}>
          Ajouter {unitPrice !== null && `· ${formatMAD(unitPrice * quantity)}`}
        </Button>
      </div>
    </div>
  );
}
