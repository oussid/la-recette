import type { ReactNode } from "react";
import { CollapsingHeader } from "@/components/collapsing-header";
import { HeaderActions } from "@/components/layout/header-actions";
import { deliveryLabel, RESTAURANT } from "@/lib/restaurant";

/** Menu header: transparent over the hero, then frosted with the store name and delivery info. */
export function StoreHeader({ children: hero }: { children: ReactNode }) {
  return (
    <CollapsingHeader
      title={
        <>
          <p className="truncate font-bold leading-tight">{RESTAURANT.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {RESTAURANT.eta} · {deliveryLabel()}
          </p>
        </>
      }
      end={<HeaderActions />}
    >
      {hero}
    </CollapsingHeader>
  );
}
