"use client";

import { useSearchParams } from "next/navigation";
import { useId } from "react";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_LENGTH } from "@/lib/password";
import { safeNext } from "@/lib/safe-redirect";
import { AuthSubmit, EmailField, TextLink } from "./form-parts";
import { PasswordInput } from "./password-input";
import { field, useAuthSubmit } from "./use-auth-submit";

export type AuthMode = "login" | "register";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const i18n = useI18n();
  const { t } = i18n;
  const next = safeNext(useSearchParams().get("next"));
  const id = useId();
  const copy = i18n.messages.auth[mode];
  const register = mode === "register";

  const { onSubmit, pending, error } = useAuthSubmit(
    (data) => {
      const email = field(data, "email");
      const password = field(data, "password");
      return register
        ? authClient.signUp.email({ email, password, name: field(data, "name") })
        : authClient.signIn.email({ email, password });
    },
    () => {
      router.push(next);
      router.refresh();
    },
  );

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {register && (
        <FormField label={t("auth.name")} htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} name="name" required maxLength={80} autoComplete="name" />
        </FormField>
      )}
      <EmailField id={`${id}-email`} />
      <FormField
        label={t("auth.password")}
        htmlFor={`${id}-password`}
        hint={register ? t("auth.passwordHint", { min: PASSWORD_LENGTH.min }) : undefined}
      >
        <PasswordInput
          id={`${id}-password`}
          name="password"
          required
          minLength={register ? PASSWORD_LENGTH.min : undefined}
          maxLength={PASSWORD_LENGTH.max}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </FormField>
      {!register && (
        <p className="-mt-2 text-end text-sm">
          <TextLink href="/forgot-password">{i18n.messages.auth.login.forgot}</TextLink>
        </p>
      )}

      <AuthSubmit pending={pending} error={error} label={copy.submit} pendingLabel={copy.pending} />
      <p className="text-center text-sm text-muted-foreground">
        {copy.question}{" "}
        <TextLink href={`/${register ? "login" : "register"}?next=${encodeURIComponent(next)}`}>{copy.switch}</TextLink>
      </p>
    </form>
  );
}
