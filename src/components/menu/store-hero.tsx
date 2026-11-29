import { BrandLogo } from "@/components/brand";
import { StoreStatusPill } from "@/components/store-status";
import { getI18n } from "@/i18n/server";
import type { I18n } from "@/i18n/translator";
import type { StoreStatus } from "@/lib/opening-hours";
import type { StoreSettings } from "@/lib/restaurant";

type HeroSettings = Pick<StoreSettings, "district" | "city" | "deliveryEnabled" | "pickupEnabled">;

/** "Livraison partout à Kénitra, ou à emporter.", or only the way the restaurant offers. */
function howToOrder(s: HeroSettings, { t }: I18n): string {
  if (s.deliveryEnabled && s.pickupEnabled) return t("store.deliveryAndPickup", { city: s.city });
  return s.deliveryEnabled ? t("store.deliveryOnly", { city: s.city }) : t("store.pickupOnly");
}

/**
 * Ink brand block at the top of the menu: the logo centred on a glowing halo, where the
 * restaurant is, how to order, and whether it takes orders now. Its bottom edge curves like
 * a bowl's rim; its top padding clears the overlaid header.
 */
export async function StoreHero({ settings, status }: { settings: HeroSettings; status: StoreStatus }) {
  const i18n = await getI18n();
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
          {settings.district} - {settings.city}
        </p>
        <p className="mt-2 max-w-xs text-balance text-white/70">{howToOrder(settings, i18n)}</p>
        <StoreStatusPill status={status} className="mt-4" />
        {!status.open && status.reason === "paused" && status.message && (
          <p className="mt-2 max-w-xs text-balance text-sm text-white/70">{status.message}</p>
        )}
      </div>
    </section>
  );
}
