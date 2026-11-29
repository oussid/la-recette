"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { BrokenLinkIcon, SecureIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { Link, useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import { AuthSubmit, NewPasswordFields } from "./form-parts";
import { field, useAuthSubmit } from "./use-auth-submit";

/**
 * Where the emailed link lands, with `?token=` once Better Auth has checked it (or
 * `?error=INVALID_TOKEN` when it was used or is too old). Saving signs every device out.
 */
export function ResetPasswordForm() {
  const { t, messages } = useI18n();
  const copy = messages.auth.resetPassword;
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("error") ? null : params.get("token");
  const [state, setState] = useState<"form" | "done" | "invalid">(token ? "form" : "invalid");

  const { onSubmit, pending, error } = useAuthSubmit(
    async (data) => {
      const result = await authClient.resetPassword({ token: token!, newPassword: field(data, "newPassword") });
      if (result.error?.code === "INVALID_TOKEN") setState("invalid");
      return result;
    },
    () => {
      setState("done");
      router.refresh(); // this browser's session, if any, was revoked too
    },
  );

  if (state === "invalid") {
    return (
      <EmptyState
        icon={<BrokenLinkIcon />}
        tone="destructive"
        title={copy.invalidTitle}
        action={
          <Button asChild size="lg">
            <Link href="/forgot-password">{copy.requestNew}</Link>
          </Button>
        }
      >
        {copy.invalidText}
      </EmptyState>
    );
  }

  if (state === "done") {
    return (
      <EmptyState
        icon={<SecureIcon />}
        tone="success"
        title={copy.doneTitle}
        action={
          <Button asChild size="lg">
            <Link href="/login">{t("nav.signIn")}</Link>
          </Button>
        }
      >
        {copy.doneText}
      </EmptyState>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <NewPasswordFields autoFocus />
      <AuthSubmit pending={pending} error={error} label={copy.submit} pendingLabel={copy.pending} />
    </form>
  );
}
