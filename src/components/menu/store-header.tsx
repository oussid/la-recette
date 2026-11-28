import type { ReactNode } from "react";
import { BrandBadge } from "@/components/brand";
import { CollapsingHeader } from "@/components/collapsing-header";
import { HeaderActions } from "@/components/layout/header-actions";
import { RESTAURANT } from "@/lib/restaurant";

/** Menu header: transparent over the hero, then frosted with the logo, store name and location. */
export function StoreHeader({ children: hero }: { children: ReactNode }) {
  return (
    <CollapsingHeader
      title={
        <div className="flex items-center gap-2.5">
          <BrandBadge />
          <div className="min-w-0">
            <p className="truncate font-extrabold leading-tight tracking-tight">{RESTAURANT.name}</p>
            <p className="truncate text-xs text-muted-foreground">{RESTAURANT.district} - {RESTAURANT.city}</p>
          </div>
        </div>
      }
      end={<HeaderActions />}
    >
      {hero}
    </CollapsingHeader>
  );
}
