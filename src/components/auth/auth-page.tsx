import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";
import { AuthForm, type AuthMode } from "./auth-form";

/** Fields of each form, for its skeleton. */
const FIELDS: Record<AuthMode, number> = { login: 2, register: 3 };

/** Login / register page: the form, and a reminder that ordering needs no account. */
export async function AuthPage({ mode }: { mode: AuthMode }) {
  const { t, messages } = await getI18n();
  const { title, subtitle } = messages.auth[mode];
  const fields = FIELDS[mode];
  return (
    <PageShell title={title} subtitle={subtitle} back={{ href: "/", label: t("nav.backToMenu") }}>
      <div className="max-w-md pt-8">
        {/* The form reads `?next=` from the URL, which is only known per request. */}
        <Suspense fallback={<FormSkeleton fields={fields} />}>
          <AuthForm mode={mode} />
        </Suspense>
        <p className="mt-10 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
          {t("auth.noAccountNeeded")}{" "}
          <Link href="/" className="font-semibold text-ink underline underline-offset-2">
            {t("nav.seeMenu")}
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
