"use client";

import type { ComponentProps, ReactNode } from "react";
import { toast } from "sonner";
import { ConfirmButton, type Confirmation } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

type Result = { ok: true; data: unknown } | { ok: false; error: string };

/**
 * One-click server action (delete, cancel, status change): spinner while it runs, a toast
 * when it worked, the error under the button when it didn't. `confirm` asks first.
 */
export function ActionButton<I>({
  action,
  input,
  children,
  confirm,
  success,
  redirectTo,
  variant = "secondary",
  size,
  className,
}: {
  action: (input: I) => Promise<Result>;
  input: I;
  children: ReactNode;
  confirm?: Confirmation;
  /** Toast shown once the action succeeded. */
  success?: string;
  redirectTo?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  /** Applies to the wrapper; `w-full` makes the button fill it. */
  className?: string;
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  const go = () =>
    run(action, input, () => {
      if (success) toast.success(success);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });
  const label = (
    <>
      {pending && <Spinner />}
      {children}
    </>
  );

  return (
    <span className={cn("inline-flex flex-col gap-1 *:data-[slot=button]:w-full", className)}>
      {confirm ? (
        <ConfirmButton confirm={confirm} onConfirm={go} variant={variant} size={size} disabled={pending}>
          {label}
        </ConfirmButton>
      ) : (
        <Button variant={variant} size={size} disabled={pending} onClick={go}>
          {label}
        </Button>
      )}
      <FieldError>{error}</FieldError>
    </span>
  );
}
