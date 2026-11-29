"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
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
  /** Collapse to a lone "+" at 0 and show a bin at 1 (an item that can be taken away). Defaults to `min === 0`. */
  removable?: boolean;
};

/**
 * − n + pill. When `removable` it starts collapsed as a lone "+", and its decrement
 * turns into a bin at 1, since the next tap removes the item.
 */
export function Stepper({ value, min = 0, max, onChange, label, size = "sm", removable = min === 0 }: StepperProps) {
  const { t } = useI18n();
  const s = sizes[size];
  const button = (name: "add" | "remove" | "decrease" | "increase", icon: ReactNode, next: number, disabled: boolean) => (
    <button
      type="button"
      aria-label={t(`common.stepper.${name}`, { label })}
      disabled={disabled}
      onClick={() => onChange(next)}
      className={cn(
        "grid shrink-0 place-items-center rounded-full transition hover:bg-black/5 active:scale-90 disabled:pointer-events-none disabled:opacity-30",
        s.button,
      )}
    >
      {icon}
    </button>
  );

  if (removable && value === 0) {
    return <span className={cn("inline-flex rounded-full bg-muted", s.pill)}>{button("add", <PlusIcon className={s.icon} />, 1, max < 1)}</span>;
  }

  const removes = removable && value === 1;
  return (
    <span className={cn("inline-flex items-center rounded-full bg-muted", s.pill)}>
      {button(
        removes ? "remove" : "decrease",
        removes ? <TrashIcon className={s.icon} /> : <MinusIcon className={s.icon} />,
        value - 1,
        value <= min,
      )}
      <span aria-live="polite" className={cn("text-center font-semibold tabular-nums", s.count)}>
        {value}
      </span>
      {button("increase", <PlusIcon className={s.icon} />, value + 1, value >= max)}
    </span>
  );
}
