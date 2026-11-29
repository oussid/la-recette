"use client";

import { useId } from "react";
import { CopyIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DAY_NAMES, type DayHours, type WeeklyHours } from "@/lib/opening-hours";
import { cn } from "@/lib/utils";
import { GroupError, useFieldError } from "../form";

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The week, a row per day: open or closed, and from when to when. A day can be copied to
 * the whole week. A closing time before the opening one runs past midnight.
 */
export function OpeningHoursEditor({ name, value, onChange }: { name: string; value: WeeklyHours; onChange: (week: WeeklyHours) => void }) {
  const update = (i: number, patch: Partial<DayHours>) => onChange(value.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  return (
    <div>
      <ul className="divide-y divide-border rounded-xl ring-1 ring-border">
        {value.map((day, i) => (
          <DayRow
            key={DAY_NAMES[i]}
            name={`${name}.${i}`}
            label={capitalize(DAY_NAMES[i])}
            day={day}
            onChange={(patch) => update(i, patch)}
            onCopyToWeek={() => onChange(value.map(() => ({ ...day })))}
          />
        ))}
      </ul>
      <GroupError name={name} />
    </div>
  );
}

function DayRow({
  name,
  label,
  day,
  onChange,
  onCopyToWeek,
}: {
  name: string;
  label: string;
  day: DayHours;
  onChange: (patch: Partial<DayHours>) => void;
  onCopyToWeek: () => void;
}) {
  const id = useId();
  const closesError = useFieldError(`${name}.closes`);
  const opensError = useFieldError(`${name}.opens`);
  const error = opensError.error ?? closesError.error;
  const pastMidnight = day.open && !error && day.closes <= day.opens;

  return (
    // Phones: the day and its copy button, then the times on a line of their own. Wider: one line.
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 sm:px-4">
      <label htmlFor={`${id}-open`} className="flex cursor-pointer items-center gap-3 sm:w-36">
        <Switch id={`${id}-open`} size="sm" checked={day.open} onCheckedChange={(open) => onChange({ open })} />
        <span className={cn("font-semibold", !day.open && "text-muted-foreground")}>{label}</span>
      </label>

      <div className="order-last flex min-h-10 basis-full flex-wrap items-center gap-2 sm:order-none sm:basis-auto sm:flex-1">
        {day.open ? (
          <>
            <TimeField
              label={`Ouverture le ${label.toLowerCase()}`}
              value={day.opens}
              invalid={!!opensError.error}
              onChange={(opens) => {
                opensError.clear();
                closesError.clear();
                onChange({ opens });
              }}
            />
            <span aria-hidden className="text-muted-foreground">
              –
            </span>
            <TimeField
              label={`Fermeture le ${label.toLowerCase()}`}
              value={day.closes}
              invalid={!!closesError.error}
              onChange={(closes) => {
                closesError.clear();
                onChange({ closes });
              }}
            />
            {pastMidnight && <span className="basis-full text-xs font-medium text-muted-foreground lg:basis-auto">Ferme le lendemain</span>}
          </>
        ) : (
          <span className="text-sm text-muted-foreground">Fermé</span>
        )}
      </div>

      <IconButton
        label={`Appliquer les horaires du ${label.toLowerCase()} à toute la semaine`}
        size="icon-sm"
        className="ml-auto text-muted-foreground"
        onClick={onCopyToWeek}
      >
        <CopyIcon className="size-4" />
      </IconButton>

      {error && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}

function TimeField({ label, value, invalid, onChange }: { label: string; value: string; invalid: boolean; onChange: (v: string) => void }) {
  return (
    <Input
      type="time"
      step={60}
      aria-label={label}
      aria-invalid={invalid}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-auto min-w-0 flex-1 tabular-nums sm:max-w-36"
    />
  );
}
