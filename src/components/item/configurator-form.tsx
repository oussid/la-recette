"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { BottomBar } from "@/components/page-parts";
import { Stepper } from "@/components/stepper";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { prefersReducedMotion } from "@/lib/scroll";
import { MAX_LINE_QUANTITY } from "@/lib/validators/cart";

/** What stops the item from being added yet: the element to bring into view, and why. */
export type Blocker = { targetId: string; message: string };

const SHAKE: Keyframe[] = [0, -6, 6, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }));

/**
 * Shared shell of the item configurators: their choices, the quantity stepper and the
 * fixed "Ajouter n pour …" button. The button always shows the live price; tapped while
 * something required is missing, it scrolls to it, shakes it and flags unmet badges.
 */
export function ConfiguratorForm({
  unitPrice,
  originalUnitPrice = unitPrice,
  blocker,
  unavailable,
  onAdd,
  children,
}: {
  unitPrice: number;
  /** The unit price without a deal's reduction: shown struck through when higher. */
  originalUnitPrice?: number;
  blocker: Blocker | null;
  /** Why the item can't be ordered at all; disables the button. */
  unavailable?: string;
  onAdd: (quantity: number) => void;
  children: ReactNode;
}) {
  const { t, money } = useI18n();
  const [quantity, setQuantity] = useState(1);
  const [attempted, setAttempted] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!blocker) {
      onAdd(quantity);
      toast.success(t("item.added", { count: quantity }));
      return;
    }
    setAttempted(true);
    const target = document.getElementById(blocker.targetId);
    const instant = prefersReducedMotion();
    target?.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" });
    if (!instant) target?.animate(SHAKE, { duration: 400, delay: 250, easing: "ease-in-out" });
  }

  return (
    <form onSubmit={submit} noValidate data-attempted={attempted || undefined}>
      {children}

      <div className="flex justify-center pt-10">
        <Stepper size="lg" value={quantity} min={1} max={MAX_LINE_QUANTITY} onChange={setQuantity} label={t("item.quantity")} />
      </div>

      <BottomBar>
        <p role="status" className="sr-only">
          {attempted && blocker?.message}
        </p>
        <Button type="submit" size="lg" disabled={unavailable !== undefined}>
          {unavailable ?? (
            <span className="tabular-nums">
              {t("item.add", { quantity })}{" "}
              {originalUnitPrice > unitPrice && (
                <s className="font-normal opacity-60">
                  <span className="sr-only">{t("common.insteadOf")} </span>
                  {money(originalUnitPrice * quantity)}
                </s>
              )}{" "}
              {money(unitPrice * quantity)}
            </span>
          )}
        </Button>
      </BottomBar>
    </form>
  );
}
