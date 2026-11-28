import { BrandLogo } from "@/components/brand";
import { RESTAURANT } from "@/lib/restaurant";

/**
 * Ink brand block at the top of the menu: the logo centred on a glowing halo, where the
 * restaurant is, and where it delivers. Its bottom edge curves like a bowl's rim; its top
 * padding clears the overlaid header.
 */
export function StoreHero() {
  return (
    <section
      aria-labelledby="store-name"
      className="relative isolate overflow-hidden rounded-b-[50%_1.75rem] bg-ink text-white sm:rounded-b-[50%_2.5rem]"
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 pb-12 pt-(--header-h) text-center">
        <div className="relative">
          <div aria-hidden className="logo-halo pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[44rem] -translate-x-1/2 -translate-y-1/2" />
          <h1 id="store-name">
            <BrandLogo
              preload
              className="w-40 drop-shadow-[0_12px_32px_rgb(0_0_0/0.5)] duration-700 animate-in fade-in zoom-in-90 motion-reduce:animate-none sm:w-48"
            />
          </h1>
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-brand">
          {RESTAURANT.district} - {RESTAURANT.city}
        </p>
        <p className="mt-2 max-w-xs text-balance text-white/70">Livraison partout à {RESTAURANT.city}, ou à emporter.</p>
      </div>
    </section>
  );
}
