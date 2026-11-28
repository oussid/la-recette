"use client";

import { useRef, type ReactNode } from "react";
import { ActionPill, HeaderBar } from "@/components/header-bar";
import { deliveryLabel, RESTAURANT } from "@/lib/restaurant";
import { useScrolledPast } from "@/lib/scroll";
import { cx } from "@/lib/text";

/**
 * Menu header: transparent over the hero, then frosted with the store name and
 * delivery info once the hero has scrolled under it.
 */
export function StoreHeader({ actions, children: hero }: { actions: ReactNode; children: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const compact = useScrolledPast(sentinel);

  return (
    <>
      <HeaderBar elevated={compact}>
        <div
          aria-hidden={!compact}
          className={cx("mr-auto min-w-0 transition-opacity duration-200", compact ? "opacity-100" : "opacity-0")}
        >
          <p className="truncate font-bold leading-tight">{RESTAURANT.name}</p>
          <p className="truncate text-xs text-muted">
            {RESTAURANT.eta} · {deliveryLabel()}
          </p>
        </div>
        <ActionPill>{actions}</ActionPill>
      </HeaderBar>

      {/* The hero slides under the transparent header; the sentinel trips when its bottom reaches the header. */}
      <div className="relative -mt-(--header-h)">
        {hero}
        <div ref={sentinel} aria-hidden className="absolute inset-x-0 bottom-(--header-h) h-px" />
      </div>
    </>
  );
}
