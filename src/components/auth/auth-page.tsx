import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthForm, type AuthMode } from "./auth-form";

const COPY: Record<AuthMode, { title: string; subtitle: string; fields: number }> = {
  login: { title: "Connexion", subtitle: "Retrouvez vos commandes et suivez-les en direct.", fields: 2 },
  register: { title: "Créer un compte", subtitle: "Suivez vos commandes et retrouvez-les à tout moment.", fields: 3 },
};

/** Login / register page: the form, and a reminder that ordering needs no account. */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const { title, subtitle, fields } = COPY[mode];
  return (
    <PageShell title={title} subtitle={subtitle} back={{ href: "/", label: "Retour à la carte" }}>
      <div className="max-w-md pt-8">
        {/* The form reads `?next=` from the URL, which is only known per request. */}
        <Suspense fallback={<FormSkeleton fields={fields} />}>
          <AuthForm mode={mode} />
        </Suspense>
        <p className="mt-10 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
          Pas besoin de compte pour commander.{" "}
          <Link href="/" className="font-semibold text-ink underline underline-offset-2">
            Voir la carte
          </Link>
        </p>
      </div>
    </PageShell>
  );
}

function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div aria-hidden className="space-y-4">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-12 rounded-xl" />
        </div>
      ))}
      <Skeleton className="mt-6 h-14 rounded-full" />
    </div>
  );
}
