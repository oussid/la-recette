"use client";

import { useId, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { MailSentIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/paths";
import { authClient } from "@/lib/auth-client";
import { AuthSubmit, EmailField, TextLink } from "./form-parts";
import { field, useAuthSubmit } from "./use-auth-submit";

/**
 * Asks for a reset link. The answer is the same whether the account exists or not, so the
 * page never tells who has one. The link comes back to the reset page in this language.
 */
export function ForgotPasswordForm() {
  const { t, rich, messages, locale } = useI18n();
  const copy = messages.auth.forgotPassword;
  const id = useId();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const { onSubmit, pending, error } = useAuthSubmit(
    (data) => authClient.requestPasswordReset({ email: field(data, "email"), redirectTo: localizePath("/reset-password", locale) }),
    (data) => setSentTo(field(data, "email")),
  );

  if (sentTo) {
    return (
      <EmptyState
        icon={<MailSentIcon />}
        tone="success"
        title={copy.sentTitle}
        action={
          <>
            <Button size="lg" variant="outline" onClick={() => setSentTo(null)}>
              {copy.otherEmail}
            </Button>
            <TextLink href="/login" className="text-sm">
              {t("auth.backToLogin")}
            </TextLink>
          </>
        }
      >
        {rich("auth.forgotPassword.sentText", { email: <bdi className="font-semibold text-foreground">{sentTo}</bdi> })}
      </EmptyState>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <EmailField id={`${id}-email`} autoFocus />
      <AuthSubmit pending={pending} error={error} label={copy.submit} pendingLabel={copy.pending} />
      <p className="text-center text-sm text-muted-foreground">
        {copy.remembered} <TextLink href="/login">{t("auth.backToLogin")}</TextLink>
      </p>
    </form>
  );
}
