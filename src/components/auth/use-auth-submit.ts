"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import type { I18n } from "@/i18n/translator";

type AuthError = { code?: string; status?: number };
/** What every `authClient` call resolves to. */
type AuthResult = { error: AuthError | null };

/** Better Auth's error codes we have words for (it only speaks English). */
const AUTH_ERRORS: Record<string, MessageKey> = {
  INVALID_EMAIL_OR_PASSWORD: "auth.errors.INVALID_EMAIL_OR_PASSWORD",
  INVALID_EMAIL: "auth.errors.INVALID_EMAIL",
  USER_ALREADY_EXISTS: "auth.errors.USER_ALREADY_EXISTS",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "auth.errors.USER_ALREADY_EXISTS",
  PASSWORD_TOO_SHORT: "auth.errors.PASSWORD_TOO_SHORT",
  PASSWORD_TOO_LONG: "auth.errors.PASSWORD_TOO_LONG",
  INVALID_PASSWORD: "auth.errors.INVALID_PASSWORD",
  INVALID_TOKEN: "auth.errors.INVALID_TOKEN",
};

function authErrorMessage(error: AuthError, { t }: I18n) {
  if (error.status === 429) return t("auth.errors.tooManyAttempts");
  const key = error.code && AUTH_ERRORS[error.code];
  return key ? (t as (key: MessageKey) => string)(key) : t("common.unexpected");
}

/** A form field's value, as typed. */
export const field = (data: FormData, name: string) => String(data.get(name) ?? "");

/**
 * The submit cycle of every auth form: read the fields, call Better Auth, then either say
 * what went wrong in the user's language or hand over to `onSuccess`.
 */
export function useAuthSubmit(
  action: (data: FormData) => Promise<AuthResult>,
  onSuccess: (data: FormData, form: HTMLFormElement) => void,
) {
  const i18n = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setError(null);
    const result = await action(data).catch((): AuthResult => ({ error: {} }));
    setPending(false);
    if (result.error) return setError(authErrorMessage(result.error, i18n));
    onSuccess(data, form);
  }

  return { onSubmit, pending, error };
}
