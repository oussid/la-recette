"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { FormField } from "@/components/form-field";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { PASSWORD_LENGTH } from "@/lib/password";
import { cn } from "@/lib/utils";
import { PasswordInput } from "./password-input";

/** An underlined link in a form's text ("Forgot your password?"). */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn("font-semibold text-foreground underline underline-offset-2", className)} {...props} />;
}

/** The end of every auth form: what went wrong, if anything, then the submit button. */
export function AuthSubmit({
  pending,
  error,
  label,
  pendingLabel,
}: {
  pending: boolean;
  error: string | null;
  label: string;
  pendingLabel: string;
}) {
  return (
    <>
      {error && (
        <Alert variant="destructive">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="pt-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner />}
          {pending ? pendingLabel : label}
        </Button>
      </div>
    </>
  );
}

/** The account's email address, submitted as `email`. */
export function EmailField({ id, autoFocus }: { id: string; autoFocus?: boolean }) {
  const { t } = useI18n();
  return (
    <FormField label={t("auth.email")} htmlFor={id}>
      <Input
        id={id}
        name="email"
        type="email"
        dir="ltr"
        required
        autoComplete="email"
        autoFocus={autoFocus}
        placeholder={t("auth.emailPlaceholder")}
      />
    </FormField>
  );
}

/**
 * A new password and its confirmation, submitted as `newPassword`. The confirmation says as
 * soon as it stops matching (not while it is still a correct beginning), and the form can't
 * be sent until both agree.
 */
export function NewPasswordFields({ autoFocus }: { autoFocus?: boolean }) {
  const { t } = useI18n();
  const id = useId();
  const confirmRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const matches = confirm !== "" && confirm === password;
  const diverged = confirm !== "" && !password.startsWith(confirm);

  useEffect(() => {
    confirmRef.current?.setCustomValidity(confirm === password ? "" : t("auth.passwordsDiffer"));
  }, [confirm, password, t]);

  return (
    <>
      <FormField label={t("auth.newPassword")} htmlFor={`${id}-new`} hint={t("auth.passwordHint", { min: PASSWORD_LENGTH.min })}>
        <PasswordInput
          id={`${id}-new`}
          name="newPassword"
          required
          minLength={PASSWORD_LENGTH.min}
          maxLength={PASSWORD_LENGTH.max}
          autoComplete="new-password"
          autoFocus={autoFocus}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </FormField>
      <FormField
        label={t("auth.confirmPassword")}
        htmlFor={`${id}-confirm`}
        error={diverged ? t("auth.passwordsDiffer") : null}
        hint={
          matches && (
            <span className="inline-flex items-center gap-1 font-medium text-green-700">
              <CheckIcon className="size-3.5" />
              {t("auth.passwordsMatch")}
            </span>
          )
        }
      >
        <PasswordInput
          ref={confirmRef}
          id={`${id}-confirm`}
          required
          maxLength={PASSWORD_LENGTH.max}
          autoComplete="new-password"
          aria-invalid={diverged || undefined}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </FormField>
    </>
  );
}
