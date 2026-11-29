"use client";

import { useId, useState, type ReactNode } from "react";
import { FormField } from "@/components/form-field";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/client";
import { centimesToInput, parseMAD } from "@/lib/money";
import { useFieldError } from "./errors";

/**
 * Every field takes the `name` of its path in the form data ("name", "options.2.price"):
 * it shows the validation error for that path, and clears it once edited.
 */
type Base = { label: string; name?: string; hint?: ReactNode; hideLabel?: boolean };

/** The language of what is typed, when it isn't the page's (a translation, a phone number). */
type Script = { lang?: string; dir?: "ltr" | "rtl" };

export function TextInput({
  label,
  name,
  hint,
  hideLabel,
  value,
  onChange,
  required,
  placeholder,
  autoFocus,
  inputMode,
  autoComplete,
  lang,
  dir,
}: Base &
  Script & {
  value: string | null | undefined;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  inputMode?: "text" | "tel" | "numeric";
  autoComplete?: string;
}) {
  const id = useId();
  const { error, clear } = useFieldError(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} hideLabel={hideLabel}>
      <Input
        id={id}
        value={value ?? ""}
        onChange={(e) => {
          clear();
          onChange(e.target.value);
        }}
        aria-invalid={!!error}
        aria-required={required}
        placeholder={placeholder}
        autoFocus={autoFocus}
        inputMode={inputMode}
        autoComplete={autoComplete}
        lang={lang}
        dir={dir}
      />
    </FormField>
  );
}

export function TextArea({ label, name, hint, hideLabel, value, onChange, placeholder, lang, dir }: Base &
  Script & {
  value: string | null | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  const { error, clear } = useFieldError(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} hideLabel={hideLabel}>
      <Textarea
        id={id}
        value={value ?? ""}
        onChange={(e) => {
          clear();
          onChange(e.target.value);
        }}
        aria-invalid={!!error}
        placeholder={placeholder}
        lang={lang}
        dir={dir}
        className="min-h-24"
      />
    </FormField>
  );
}

export function NumberInput({ label, name, hint, value, onChange, min = 0 }: Base & { value: number; onChange: (v: number) => void; min?: number }) {
  const id = useId();
  const { error, clear } = useFieldError(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error}>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        dir="ltr"
        min={min}
        step={1}
        value={value}
        aria-invalid={!!error}
        onChange={(e) => {
          clear();
          onChange(Math.trunc(Number(e.target.value)));
        }}
      />
    </FormField>
  );
}

/** Edits MAD as text, stores integer centimes. Flags input it can't read as an amount. */
export function MoneyInput({ label, name, hint, hideLabel, value, onChange }: Base & { value: number; onChange: (centimes: number) => void }) {
  const id = useId();
  const { t } = useI18n();
  const { error, clear } = useFieldError(name);
  const [text, setText] = useState(centimesToInput(value));
  const unreadable = Number.isNaN(parseMAD(text));
  const message = unreadable ? t("validation.amount") : error;
  return (
    <FormField label={label} htmlFor={id} hint={hint} hideLabel={hideLabel} error={message}>
      <InputGroup>
        <InputGroupInput
          id={id}
          inputMode="decimal"
          dir="ltr"
          value={text}
          aria-invalid={!!message}
          className="tabular-nums"
          onChange={(e) => {
            clear();
            setText(e.target.value);
            const c = parseMAD(e.target.value);
            if (!Number.isNaN(c)) onChange(c);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText>MAD</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    </FormField>
  );
}

/** On/off setting: the whole row is the label, the switch sits at its end. */
export function Toggle({ label, name, hint, checked, onChange }: Base & { checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  const { error, clear } = useFieldError(name);
  // A fragment, not a wrapper: the row keeps its place in the section's spacing.
  return (
    <>
      <Field orientation="horizontal" data-invalid={!!error || undefined} className="items-start gap-4">
        <FieldLabel htmlFor={id} className="flex-1 flex-col items-start gap-0.5">
          <span className="font-semibold">{label}</span>
          {hint && <span className="text-sm font-normal leading-snug text-muted-foreground">{hint}</span>}
        </FieldLabel>
        <Switch
          id={id}
          checked={checked}
          aria-invalid={!!error}
          onCheckedChange={(v) => {
            clear();
            onChange(v);
          }}
          className="mt-0.5"
        />
      </Field>
      {error && <FieldError className="-mt-3">{error}</FieldError>}
    </>
  );
}

/** Pick one of `options`: a styled dropdown that still works with keyboard and screen readers. */
export function SelectInput({ label, name, hint, value, onChange, options, placeholder }: Base & {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const id = useId();
  const { t } = useI18n();
  const { error, clear } = useFieldError(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error}>
      <Select
        value={value}
        onValueChange={(v) => {
          clear();
          onChange(v);
        }}
      >
        <SelectTrigger id={id} aria-invalid={!!error}>
          <SelectValue placeholder={placeholder ?? t("admin.form.choose")} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

/** <input type="datetime-local"> value in local time. */
const toLocal = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";

export function DateTimeInput({ label, name, hint, value, onChange }: Base & { value: Date | null; onChange: (v: Date | null) => void }) {
  const id = useId();
  const { error, clear } = useFieldError(name);
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error}>
      <Input
        id={id}
        type="datetime-local"
        dir="ltr"
        value={toLocal(value)}
        aria-invalid={!!error}
        onChange={(e) => {
          clear();
          onChange(e.target.value ? new Date(e.target.value) : null);
        }}
      />
    </FormField>
  );
}

/** An error for a group of fields (a list that needs at least one row), shown where the group is. */
export function GroupError({ name }: { name: string }) {
  const { error } = useFieldError(name);
  return error ? <FieldError data-invalid>{error}</FieldError> : null;
}
