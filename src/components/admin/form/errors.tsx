"use client";

import { createContext, useContext } from "react";

/** Validation messages by field path ("name", "options.2.price"), as zod reports them. */
export type FieldErrors = Record<string, string>;

type ErrorsApi = { errors: FieldErrors; clear: (name: string) => void };

const ErrorsContext = createContext<ErrorsApi>({ errors: {}, clear: () => {} });

export const FormErrorsProvider = ErrorsContext;

/** First message per path, with the action's `data.` envelope stripped. */
export function toFieldErrors(issues: { path: string; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const { path, message } of issues) {
    const key = path.replace(/^data\.?/, "");
    out[key] ??= message;
  }
  return out;
}

/** The error of one field, and a way to clear it once the admin edits it. */
export function useFieldError(name: string | undefined) {
  const { errors, clear } = useContext(ErrorsContext);
  return { error: name ? errors[name] : undefined, clear: () => name && errors[name] && clear(name) };
}

/** Errors anywhere under `prefix` ("sections.1."), for a collapsed card to open and point at them. */
export function useErrorsUnder(prefix: string): string[] {
  const { errors } = useContext(ErrorsContext);
  return Object.entries(errors)
    .filter(([path]) => path === prefix.replace(/\.$/, "") || path.startsWith(prefix))
    .map(([, message]) => message);
}
