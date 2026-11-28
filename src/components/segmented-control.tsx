"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Segment<T extends string> = { value: T; label: string; hint?: string; icon?: ReactNode };

/**
 * Pick one of a few options, side by side: real radios (keyboard and screen readers work
 * as usual), the checked one raised on white over a grey track.
 */
export function SegmentedControl<T extends string>({
  label,
  value,
  onChange,
  segments,
  className,
}: {
  /** Names the group for screen readers. */
  label: string;
  value: T;
  onChange: (value: T) => void;
  segments: Segment<T>[];
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-muted p-1", className)}>
      <legend className="sr-only">{label}</legend>
      {segments.map((s) => (
        <label
          key={s.value}
          className="flex cursor-pointer items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 text-muted-foreground transition has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
        >
          <input type="radio" name={name} checked={value === s.value} onChange={() => onChange(s.value)} className="sr-only" />
          {s.icon}
          <span className="leading-tight">
            <span className="block font-semibold">{s.label}</span>
            {s.hint && <span className="block text-xs text-muted-foreground">{s.hint}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
