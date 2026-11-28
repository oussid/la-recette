import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand";
import { BikeIcon, ClockIcon } from "@/components/icons";
import { deliveryLabel, RESTAURANT } from "@/lib/restaurant";

/** Black brand block at the top of the menu; its top padding clears the overlaid header. */
export function StoreHero() {
  return (
    <section aria-labelledby="store-name" className="relative overflow-hidden bg-ink text-white">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" />
      <div className="relative mx-auto max-w-2xl px-4 pb-8 pt-[calc(var(--header-h)+1.5rem)]">
        <BrandMark size="lg" />
        <h1 id="store-name" className="mt-4 text-3xl font-extrabold tracking-tight">
          {RESTAURANT.name}
        </h1>
        <p className="mt-1 text-white/70">{RESTAURANT.tagline}</p>
        <ul className="mt-5 flex flex-wrap gap-2 text-sm font-medium">
          <InfoChip icon={<ClockIcon className="size-4" />}>{RESTAURANT.eta}</InfoChip>
          <InfoChip icon={<BikeIcon className="size-4" />}>{deliveryLabel()}</InfoChip>
        </ul>
      </div>
    </section>
  );
}

function InfoChip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/10">
      <span className="text-brand">{icon}</span>
      {children}
    </li>
  );
}
