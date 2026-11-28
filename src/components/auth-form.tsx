"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, ErrorText, Field } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-redirect";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    setPending(true);
    setError(null);
    const { error } =
      mode === "login"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(data.get("name")) });
    setPending(false);
    if (error) return setError(error.message ?? "Something went wrong");
    router.push(next);
    router.refresh();
  }

  const other = mode === "login" ? "register" : "login";
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-3">
      <h1>{mode === "login" ? "Sign in" : "Create account"}</h1>
      {mode === "register" && (
        <Field label="Name"><input name="name" required maxLength={80} autoComplete="name" /></Field>
      )}
      <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Password" hint={mode === "register" ? "At least 10 characters" : undefined}>
        <input
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 10 : undefined}
          maxLength={128}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="w-full" disabled={pending}>
        {mode === "login" ? "Sign in" : "Sign up"}
      </Button>
      <p className="text-center text-sm">
        <Link href={`/${other}?next=${encodeURIComponent(next)}`} className="underline">
          {mode === "login" ? "No account? Sign up" : "Have an account? Sign in"}
        </Link>
      </p>
    </form>
  );
}
