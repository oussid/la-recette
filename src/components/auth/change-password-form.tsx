"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import { useI18n } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_LENGTH } from "@/lib/password";
import { AuthSubmit, NewPasswordFields, TextLink } from "./form-parts";
import { PasswordInput } from "./password-input";
import { field, useAuthSubmit } from "./use-auth-submit";

/** For a signed-in user: the current password, a new one, and whether to sign other devices out. */
export function ChangePasswordForm() {
  const { messages } = useI18n();
  const copy = messages.auth.changePassword;
  const id = useId();
  // Bumped after a change: remounting the form clears every field.
  const [version, setVersion] = useState(0);

  const { onSubmit, pending, error } = useAuthSubmit(
    (data) =>
      authClient.changePassword({
        currentPassword: field(data, "currentPassword"),
        newPassword: field(data, "newPassword"),
        revokeOtherSessions: data.has("revokeOtherSessions"),
      }),
    () => {
      setVersion((v) => v + 1);
      toast.success(copy.done);
    },
  );

  return (
    <form key={version} onSubmit={onSubmit} className="space-y-5">
      <FormField
        label={copy.current}
        htmlFor={`${id}-current`}
        hint={<TextLink href="/forgot-password">{messages.auth.login.forgot}</TextLink>}
      >
        <PasswordInput
          id={`${id}-current`}
          name="currentPassword"
          required
          maxLength={PASSWORD_LENGTH.max}
          autoComplete="current-password"
        />
      </FormField>
      <NewPasswordFields />
      <label htmlFor={`${id}-others`} className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/60 p-3.5">
        <Checkbox id={`${id}-others`} name="revokeOtherSessions" defaultChecked className="mt-0.5" />
        <span className="leading-snug">
          <span className="block font-semibold">{copy.signOutOthers}</span>
          <span className="block text-sm text-muted-foreground">{copy.signOutOthersHint}</span>
        </span>
      </label>
      <AuthSubmit pending={pending} error={error} label={copy.submit} pendingLabel={copy.pending} />
    </form>
  );
}
