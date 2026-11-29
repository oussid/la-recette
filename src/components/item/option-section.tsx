"use client";

import type { ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/**
 * One block of choices: bold title, rule hint and an "Obligatoire" badge that ticks once
 * satisfied. Inside a `ConfiguratorForm` that was submitted too early, unmet badges turn red.
 * `id` is the scroll target for that early submit.
 */
export function OptionSection({
  id,
  title,
  hint,
  required,
  met,
  children,
}: {
  id: string;
  title: string;
  hint: string;
  required: boolean;
  met: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset
      id={id}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-hint`}
      className="scroll-mt-[calc(var(--header-h)+1rem)] pt-8"
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-bold leading-snug">
            {title}
          </h2>
          <p id={`${id}-hint`} className="mt-0.5 text-sm text-muted-foreground">
            {hint}
          </p>
        </div>
        {required && <RequiredBadge met={met} />}
      </div>
      {children}
    </fieldset>
  );
}

function RequiredBadge({ met }: { met: boolean }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "mt-1 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
        met ? "bg-ink text-white" : "bg-muted text-ink in-data-attempted:bg-red-50 in-data-attempted:text-red-700",
      )}
    >
      {met && <CheckIcon className="size-3.5" strokeWidth={3} />}
      {t("common.required")}
      {met && <span className="sr-only"> ({t("common.done")})</span>}
    </span>
  );
}

const rowClass =
  "-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors aria-disabled:opacity-40";

/**
 * A choice row: name with its price below (a surcharge, or a deal's reduced price), control at the end. `label` rows are
 * fully tappable (radio/checkbox); stepper rows aren't, their buttons are the targets.
 */
export function OptionRow({
  name,
  price,
  disabled,
  tappable = false,
  children: control,
}: {
  name: string;
  price?: ReactNode;
  disabled: boolean;
  tappable?: boolean;
  children: ReactNode;
}) {
  const text = (
    <span className="min-w-0 flex-1">
      <span className="block leading-snug">{name}</span>
      {price && <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">{price}</span>}
    </span>
  );
  return tappable ? (
    <label aria-disabled={disabled} className={cn(rowClass, "font-normal", disabled ? "cursor-default" : "cursor-pointer active:bg-muted")}>
      {text}
      {control}
    </label>
  ) : (
    <div aria-disabled={disabled} className={rowClass}>
      {text}
      {control}
    </div>
  );
}

/**
 * The real radio/checkbox (visually hidden, so keyboard and screen readers work as
 * usual) plus its drawn indicator. A checked radio calls `onDeselect` when tapped
 * again, if given: optional one-of-many sections can be cleared.
 */
export function ChoiceInput({
  type,
  name,
  checked,
  disabled,
  onSelect,
  onDeselect,
}: {
  type: "radio" | "checkbox";
  name: string;
  checked: boolean;
  disabled: boolean;
  onSelect: () => void;
  onDeselect?: () => void;
}) {
  return (
    <>
      <input
        type={type}
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={() => (checked ? onDeselect?.() : onSelect())}
        onClick={type === "radio" && checked ? onDeselect : undefined}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "grid size-6 shrink-0 place-items-center border-2 border-neutral-300 text-white transition",
          "peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
          "[&>*]:scale-50 [&>*]:opacity-0 [&>*]:transition peer-checked:[&>*]:scale-100 peer-checked:[&>*]:opacity-100",
          type === "radio" ? "rounded-full" : "rounded-md",
        )}
      >
        {type === "radio" ? <span className="size-2 rounded-full bg-white" /> : <CheckIcon className="size-4" strokeWidth={3} />}
      </span>
    </>
  );
}
