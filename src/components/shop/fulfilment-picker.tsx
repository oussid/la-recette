import { FulfilmentIcon } from "@/components/icons";
import { FULFILMENT_LABELS, FULFILMENT_TYPES, type Fulfilment } from "@/lib/order-status";
import { RESTAURANT } from "@/lib/restaurant";

const HINTS: Record<Fulfilment, string> = { delivery: RESTAURANT.eta, pickup: "Au restaurant" };

/** Delivery / pickup segmented control: real radios, the checked one raised on white. */
export function FulfilmentPicker({ value, onChange }: { value: Fulfilment; onChange: (f: Fulfilment) => void }) {
  return (
    <fieldset className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
      <legend className="sr-only">Mode de commande</legend>
      {FULFILMENT_TYPES.map((f) => (
        <label
          key={f}
          className="flex cursor-pointer items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 font-normal text-muted-foreground transition has-checked:bg-white has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
        >
          <input type="radio" name="fulfilment" checked={value === f} onChange={() => onChange(f)} className="sr-only" />
          <FulfilmentIcon fulfilment={f} />
          <span className="leading-tight">
            <span className="block font-semibold">{FULFILMENT_LABELS[f]}</span>
            <span className="block text-xs text-muted-foreground">{HINTS[f]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
