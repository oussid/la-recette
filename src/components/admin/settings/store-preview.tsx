"use client";

import type { ReactNode } from "react";
import { BrandGlow } from "@/components/brand";
import { BikeIcon, ChatIcon, StoreIcon } from "@/components/icons";
import { StatusPill, StoreStatusPill } from "@/components/store-status";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";
import { localize } from "@/i18n/content";
import { storeStatus } from "@/lib/opening-hours";
import { formatFee, type StoreSettings } from "@/lib/restaurant";
import { useNow } from "@/lib/use-now";

/**
 * What customers see with these settings right now: open or not, and how they can order.
 * It follows the form as it's edited, before anything is saved, in the admin's language.
 */
export function StorePreview({ settings }: { settings: StoreSettings }) {
  const i18n = useI18n();
  const { t } = i18n;
  const s = localize(settings, i18n.locale);
  const now = useNow();
  const status = now && storeStatus(s, now);

  return (
    <section aria-labelledby="store-preview" className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white shadow-sm sm:p-6">
      <BrandGlow />
      <div className="relative">
        <h2 id="store-preview" className="text-xs font-semibold uppercase tracking-wider text-white/50">
          {t("admin.settings.preview.title")}
        </h2>

        <div aria-live="polite" className="mt-3">
          {!s.whatsappNumber ? (
            <StatusPill tone="closed">{t("admin.settings.preview.unavailable")}</StatusPill>
          ) : status ? (
            <StoreStatusPill status={status} />
          ) : (
            <Skeleton className="h-7 w-40 rounded-full bg-white/10" />
          )}
          {!s.whatsappNumber ? (
            <p className="mt-2 text-sm text-white/70">{t("admin.settings.preview.noNumber")}</p>
          ) : (
            status &&
            !status.open &&
            status.reason === "paused" &&
            s.pauseMessage && <p className="mt-2 text-sm text-white/70">« {s.pauseMessage} »</p>
          )}
        </div>

        <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-brand">
          {s.district || t("admin.settings.preview.district")} - {s.city || t("admin.settings.preview.city")}
        </p>

        <ul className="mt-4 space-y-3 border-t border-white/10 pt-4 text-sm">
          <PreviewRow icon={<BikeIcon className="size-4" />} title={i18n.messages.orders.fulfilment.delivery} off={!s.deliveryEnabled}>
            {[
              s.deliveryEta,
              formatFee(s.deliveryFee, i18n),
              s.deliveryMinimum > 0 && t("admin.settings.preview.minimum", { amount: i18n.money(s.deliveryMinimum) }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </PreviewRow>
          <PreviewRow icon={<StoreIcon className="size-4" />} title={i18n.messages.orders.fulfilment.pickup} off={!s.pickupEnabled}>
            {s.pickupAddress ?? t("admin.settings.preview.atRestaurant")}
          </PreviewRow>
          <PreviewRow icon={<ChatIcon className="size-4" />} title="WhatsApp" off={!s.whatsappNumber}>
            <bdi dir="ltr">+{s.whatsappNumber}</bdi>
          </PreviewRow>
        </ul>

        <p className="mt-4 text-xs text-white/40">{t("admin.settings.preview.live")}</p>
      </div>
    </section>
  );
}

function PreviewRow({ icon, title, off, children }: { icon: ReactNode; title: string; off: boolean; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <li className="flex gap-3">
      <span className={off ? "mt-0.5 text-white/30" : "mt-0.5 text-brand"}>{icon}</span>
      <span className="min-w-0">
        <span className={off ? "block font-semibold text-white/40" : "block font-semibold"}>{title}</span>
        <span className="block break-words text-white/60">{off ? t("admin.settings.preview.notOffered") : children}</span>
      </span>
    </li>
  );
}
