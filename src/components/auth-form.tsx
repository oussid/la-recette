"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, ErrorText, Field } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-redirect";

const AUTH_ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect",
  INVALID_EMAIL: "Adresse e-mail invalide",
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet e-mail",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail",
  PASSWORD_TOO_SHORT: "Mot de passe trop court",
  PASSWORD_TOO_LONG: "Mot de passe trop long",
};

/** Better Auth returns English messages; show French ones for the common cases. */
function authErrorMessage(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Trop de tentatives, réessayez dans un moment";
  return (error.code && AUTH_ERRORS[error.code]) || "Une erreur est survenue";
}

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
    if (error) return setError(authErrorMessage(error));
    router.push(next);
    router.refresh();
  }

  const other = mode === "login" ? "register" : "login";
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-3">
      <h1>{mode === "login" ? "Connexion" : "Créer un compte"}</h1>
      {mode === "register" && (
        <Field label="Nom"><input name="name" required maxLength={80} autoComplete="name" /></Field>
      )}
      <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Mot de passe" hint={mode === "register" ? "Au moins 10 caractères" : undefined}>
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
        {mode === "login" ? "Se connecter" : "Créer mon compte"}
      </Button>
      <p className="text-center text-sm">
        <Link href={`/${other}?next=${encodeURIComponent(next)}`} className="underline">
          {mode === "login" ? "Pas de compte ? Inscrivez-vous" : "Déjà un compte ? Connectez-vous"}
        </Link>
      </p>
    </form>
  );
}
