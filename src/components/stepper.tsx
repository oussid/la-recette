import type { ReactNode } from "react";
import { cx } from "@/lib/text";
import { MinusIcon, PlusIcon, TrashIcon } from "./icons";

const sizes = {
  sm: { pill: "h-9 p-0.5 text-sm", button: "size-8", icon: "size-4", count: "min-w-6" },
  lg: { pill: "h-14 p-1.5 text-lg", button: "size-11", icon: "size-6", count: "min-w-10" },
};

type StepperProps = {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  /** What is being counted, completing the button labels: "Augmenter {label}". */
  label: string;
  size?: keyof typeof sizes;
};

/**
 * − n + pill. With `min` 0 it starts collapsed as a lone "+", and its decrement
 * turns into a bin at 1, since the next tap removes the item.
 */
export function Stepper({ value, min = 0, max, onChange, label, size = "sm" }: StepperProps) {
  const s = sizes[size];
  const button = (name: string, icon: ReactNode, next: number, disabled: boolean) => (
    <button
      type="button"
      aria-label={`${name} ${label}`}
      disabled={disabled}
      onClick={() => onChange(next)}
      className={cx(
        "grid shrink-0 place-items-center rounded-full transition hover:bg-black/5 active:scale-90 disabled:pointer-events-none disabled:opacity-30",
        s.button,
      )}
    >
      {icon}
    </button>
  );

  if (min === 0 && value === 0) {
    return <span className={cx("inline-flex rounded-full bg-surface-2", s.pill)}>{button("Ajouter", <PlusIcon className={s.icon} />, 1, max < 1)}</span>;
  }

  const removes = min === 0 && value === 1;
  return (
    <span className={cx("inline-flex items-center rounded-full bg-surface-2", s.pill)}>
      {button(
        removes ? "Retirer" : "Diminuer",
        removes ? <TrashIcon className={s.icon} /> : <MinusIcon className={s.icon} />,
        value - 1,
        value <= min,
      )}
      <span aria-live="polite" className={cx("text-center font-semibold tabular-nums", s.count)}>
        {value}
      </span>
      {button("Augmenter", <PlusIcon className={s.icon} />, value + 1, value >= max)}
    </span>
  );
}
