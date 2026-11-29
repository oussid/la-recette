"use client";

import { useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { AlertIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { Link, useRouter } from "@/i18n/navigation";
import type { I18n } from "@/i18n/translator";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-redirect";
import { PasswordInput } from "./password-input";

export type AuthMode = "login" | "register";

/** Better Auth's error codes we have words for (it only speaks English). */
const AUTH_ERRORS: Record<string, MessageKey> = {
  INVALID_EMAIL_OR_PASSWORD: "auth.errors.INVALID_EMAIL_OR_PASSWORD",
  INVALID_EMAIL: "auth.errors.INVALID_EMAIL",
  USER_ALREADY_EXISTS: "auth.errors.USER_ALREADY_EXISTS",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "auth.errors.USER_ALREADY_EXISTS",
  PASSWORD_TOO_SHORT: "auth.errors.PASSWORD_TOO_SHORT",
  PASSWORD_TOO_LONG: "auth.errors.PASSWORD_TOO_LONG",
};

function authErrorMessage(error: { code?: string; status?: number }, { t }: I18n) {
  if (error.status === 429) return t("auth.errors.tooManyAttempts");
  const key = error.code && AUTH_ERRORS[error.code];
  return key ? (t as (key: MessageKey) => string)(key) : t("common.unexpected");
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const i18n = useI18n();
  const { t } = i18n;
  const next = safeNext(useSearchParams().get("next"));
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const copy = i18n.messages.auth[mode];
  const register = mode === "register";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    setPending(true);
    setError(null);
    const { error } = register
      ? await authClient.signUp.email({ email, password, name: String(data.get("name")) })
      : await authClient.signIn.email({ email, password });
    setPending(false);
    if (error) return setError(authErrorMessage(error, i18n));
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {register && (
        <FormField label={t("auth.name")} htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} name="name" required maxLength={80} autoComplete="name" />
        </FormField>
      )}
      <FormField label={t("auth.email")} htmlFor={`${id}-email`}>
        <Input id={`${id}-email`} name="email" type="email" dir="ltr" required autoComplete="email" placeholder={t("auth.emailPlaceholder")} />
      </FormField>
      <FormField label={t("auth.password")} htmlFor={`${id}-password`} hint={register ? t("auth.passwordHint") : undefined}>
        <PasswordInput
          id={`${id}-password`}
          name="password"
          required
          minLength={register ? 10 : undefined}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </FormField>

      {error && (
        <Alert variant="destructive">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="pt-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner />}
          {pending ? copy.pending : copy.submit}
        </Button>
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {copy.question}{" "}
        <Link
          href={`/${register ? "login" : "register"}?next=${encodeURIComponent(next)}`}
          className="font-semibold text-foreground underline underline-offset-2"
        >
          {copy.switch}
        </Link>
      </p>
    </form>
  );
}
