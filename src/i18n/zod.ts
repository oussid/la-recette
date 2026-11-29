import { z } from "zod";
import type { Locale } from "./config";
import { isMessageKey, type I18n } from "./translator";

const ZOD_LOCALES: Record<Locale, () => { localeError: z.core.$ZodErrorMap }> = { fr: z.locales.fr, ar: z.locales.ar };

export type ValidationIssue = { path: string; message: string };

export type Validation<T> = { success: true; data: T } | { success: false; issues: ValidationIssue[] };

/**
 * Parses `data` with `schema`, saying what's wrong in the user's language: zod's own messages
 * come from its locale, and the app's messages are dictionary keys ("validation.required"),
 * translated here with the issue's bounds as values ("Au moins {minimum} %").
 * The one way forms (client) and actions (server) validate.
 */
export function validate<S extends z.ZodType>(schema: S, data: unknown, i18n: I18n): Validation<z.output<S>> {
  const parsed = schema.safeParse(data, { error: ZOD_LOCALES[i18n.locale]().localeError });
  if (parsed.success) return { success: true, data: parsed.data };
  return {
    success: false,
    issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issueMessage(issue, i18n) })),
  };
}

function issueMessage(issue: z.core.$ZodIssue, i18n: I18n): string {
  if (!isMessageKey(i18n.messages, issue.message)) return issue.message;
  const bounds = issue as { minimum?: number | bigint; maximum?: number | bigint };
  return (i18n.t as (key: string, values?: Record<string, string | number>) => string)(issue.message, {
    minimum: String(bounds.minimum ?? ""),
    maximum: String(bounds.maximum ?? ""),
  });
}
