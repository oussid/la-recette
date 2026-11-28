import { FulfilmentIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { FULFILMENT_LABELS, FULFILMENT_TYPES, type Fulfilment } from "@/lib/order-status";
import { RESTAURANT } from "@/lib/restaurant";

const HINTS: Record<Fulfilment, string> = { delivery: RESTAURANT.eta, pickup: "Au restaurant" };

/** Delivery / pickup choice at checkout. */
export function FulfilmentPicker({ value, onChange }: { value: Fulfilment; onChange: (f: Fulfilment) => void }) {
  return (
    <SegmentedControl
      label="Mode de commande"
      value={value}
      onChange={onChange}
      segments={FULFILMENT_TYPES.map((f) => ({
        value: f,
        label: FULFILMENT_LABELS[f],
        hint: HINTS[f],
        icon: <FulfilmentIcon fulfilment={f} />,
      }))}
    />
  );
}
