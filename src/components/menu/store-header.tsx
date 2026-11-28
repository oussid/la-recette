import type { ReactNode } from "react";
import { CollapsingHeader } from "@/components/collapsing-header";
import { ActionPill } from "@/components/header-bar";
import { deliveryLabel, RESTAURANT } from "@/lib/restaurant";

/** Menu header: transparent over the hero, then frosted with the store name and delivery info. */
export function StoreHeader({ actions, children: hero }: { actions: ReactNode; children: ReactNode }) {
  return (
    <CollapsingHeader
      title={
        <>
          <p className="truncate font-bold leading-tight">{RESTAURANT.name}</p>
          <p className="truncate text-xs text-muted">
            {RESTAURANT.eta} · {deliveryLabel()}
          </p>
        </>
      }
      end={<ActionPill>{actions}</ActionPill>}
    >
      {hero}
    </CollapsingHeader>
  );
}
