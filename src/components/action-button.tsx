"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button, ErrorText } from "@/components/ui";
import { useAction } from "@/lib/use-action";

type Result = { ok: true; data: unknown } | { ok: false; error: string };

/** One-click server action (delete, cancel, status change) with optional confirm + redirect. */
export function ActionButton<I>({
  action,
  input,
  children,
  confirm,
  redirectTo,
  variant = "secondary",
}: {
  action: (input: I) => Promise<Result>;
  input: I;
  children: ReactNode;
  confirm?: string;
  redirectTo?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant={variant}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          run(action, input, () => (redirectTo ? router.push(redirectTo) : router.refresh()));
        }}
      >
        {children}
      </Button>
      <ErrorText>{error}</ErrorText>
    </span>
  );
}
