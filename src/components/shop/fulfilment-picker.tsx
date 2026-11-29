import { FulfilmentIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { FULFILMENT_LABELS, type Fulfilment } from "@/lib/order-status";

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
  const hints: Record<Fulfilment, string> = { delivery: eta, pickup: "Au restaurant" };
  return (
    <SegmentedControl
      label="Mode de commande"
      value={value}
      onChange={onChange}
      segments={offered.map((f) => ({
        value: f,
        label: FULFILMENT_LABELS[f],
        hint: hints[f],
        icon: <FulfilmentIcon fulfilment={f} />,
      }))}
    />
  );
}
