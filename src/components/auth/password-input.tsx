"use client";

import { useState, type ComponentProps } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { useI18n } from "@/i18n/client";

/** Password field with a show/hide toggle at its end. */
export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  return (
    <InputGroup>
      <InputGroupInput dir="ltr" {...props} type={shown ? "text" : "password"} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={t(shown ? "auth.hidePassword" : "auth.showPassword")}
          aria-pressed={shown}
          onClick={() => setShown((s) => !s)}
          className="rounded-full text-muted-foreground hover:text-foreground"
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
