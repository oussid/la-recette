"use client";

import { FulfilmentIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { useI18n } from "@/i18n/client";
import type { Fulfilment } from "@/lib/order-status";

/** Delivery / pickup choice at checkout, among the ways the restaurant `offered`. */
export function FulfilmentPicker({
  offered,
  eta,
  value,
  onChange,
}: {
  offered: Fulfilment[];
  /** Typical delivery time, shown under "Livraison". */
  eta: string;
  value: Fulfilment;
  onChange: (f: Fulfilment) => void;
}) {
  const { t, messages } = useI18n();
  const hints: Record<Fulfilment, string> = { delivery: eta, pickup: t("checkout.atRestaurant") };
  return (
    <SegmentedControl
      label={t("checkout.mode")}
      value={value}
      onChange={onChange}
      segments={offered.map((f) => ({
        value: f,
        label: messages.orders.fulfilment[f],
        hint: hints[f],
        icon: <FulfilmentIcon fulfilment={f} />,
      }))}
    />
  );
}
