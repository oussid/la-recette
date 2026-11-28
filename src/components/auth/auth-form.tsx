"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { AlertIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-redirect";
import { PasswordInput } from "./password-input";

export type AuthMode = "login" | "register";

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

const COPY: Record<AuthMode, { submit: string; pending: string; question: string; switchLabel: string }> = {
  login: { submit: "Se connecter", pending: "Connexion…", question: "Pas encore de compte ?", switchLabel: "Inscrivez-vous" },
  register: { submit: "Créer mon compte", pending: "Création…", question: "Déjà un compte ?", switchLabel: "Connectez-vous" },
};

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const copy = COPY[mode];
  const register = mode === "register";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    setPending(true);
    setError(null);
    const { error } = register
      ? await authClient.signUp.email({ email, password, name: String(data.get("name")) })
      : await authClient.signIn.email({ email, password });
    setPending(false);
    if (error) return setError(authErrorMessage(error));
    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {register && (
        <FormField label="Nom" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} name="name" required maxLength={80} autoComplete="name" />
        </FormField>
      )}
      <FormField label="E-mail" htmlFor={`${id}-email`}>
        <Input id={`${id}-email`} name="email" type="email" required autoComplete="email" placeholder="vous@exemple.com" />
      </FormField>
      <FormField label="Mot de passe" htmlFor={`${id}-password`} hint={register ? "Au moins 10 caractères" : undefined}>
        <PasswordInput
          id={`${id}-password`}
          name="password"
          required
          minLength={register ? 10 : undefined}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </FormField>

      {error && (
        <Alert variant="destructive">
          <AlertIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="pt-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner />}
          {pending ? copy.pending : copy.submit}
        </Button>
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {copy.question}{" "}
        <Link
          href={`/${register ? "login" : "register"}?next=${encodeURIComponent(next)}`}
          className="font-semibold text-foreground underline underline-offset-2"
        >
          {copy.switchLabel}
        </Link>
      </p>
    </form>
  );
}
