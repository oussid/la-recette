"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Stepper } from "@/components/stepper";
import { buttonClass } from "@/components/ui";
import { formatMAD } from "@/lib/money";
import { prefersReducedMotion } from "@/lib/scroll";
import { cx } from "@/lib/text";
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
  blocker,
  unavailable,
  onAdd,
  children,
}: {
  unitPrice: number;
  blocker: Blocker | null;
  /** Why the item can't be ordered at all; disables the button. */
  unavailable?: string;
  onAdd: (quantity: number) => void;
  children: ReactNode;
}) {
  const [quantity, setQuantity] = useState(1);
  const [attempted, setAttempted] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!blocker) return onAdd(quantity);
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
        <Stepper size="lg" value={quantity} min={1} max={MAX_LINE_QUANTITY} onChange={setQuantity} label="la quantité" />
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-white via-white/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        <div className="mx-auto max-w-2xl">
          <p role="status" className="sr-only">
            {attempted && blocker?.message}
          </p>
          <button
            type="submit"
            disabled={unavailable !== undefined}
            className={cx(buttonClass("primary"), "pointer-events-auto h-14 w-full text-base shadow-lg shadow-black/10")}
          >
            <span className="tabular-nums">{unavailable ?? `Ajouter ${quantity} pour ${formatMAD(unitPrice * quantity)}`}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
