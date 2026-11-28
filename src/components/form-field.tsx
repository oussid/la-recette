import type { ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

/**
 * Label, control, then a hint or an error. `htmlFor` must be the control's id, so the
 * label names it and tapping the label focuses it.
 */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  hideLabel = false,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string | null;
  /** Keeps the label for screen readers only, where the context already says what the field is. */
  hideLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <Field data-invalid={!!error || undefined}>
      <FieldLabel htmlFor={htmlFor} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}
