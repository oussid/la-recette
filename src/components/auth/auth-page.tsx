import { Suspense, type ReactNode } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";
import { AuthForm } from "./auth-form";
import { ForgotPasswordForm } from "./forgot-password-form";
import { ResetPasswordForm } from "./reset-password-form";

export type AuthPageMode = "login" | "register" | "forgotPassword" | "resetPassword";

/** Each page's form, how many fields its skeleton shows, and whether to remind guests they can order without an account. */
const PAGES: Record<AuthPageMode, { form: ReactNode; fields: number; guestNote?: boolean }> = {
  login: { form: <AuthForm mode="login" />, fields: 2, guestNote: true },
  register: { form: <AuthForm mode="register" />, fields: 3, guestNote: true },
  forgotPassword: { form: <ForgotPasswordForm />, fields: 1 },
  resetPassword: { form: <ResetPasswordForm />, fields: 2 },
};

/** The account pages for guests: sign in, sign up, and getting back in after a forgotten password. */
export async function AuthPage({ mode }: { mode: AuthPageMode }) {
  const { t, messages } = await getI18n();
  const { title, subtitle } = messages.auth[mode];
  const { form, fields, guestNote } = PAGES[mode];
  return (
    <PageShell title={title} subtitle={subtitle} back={{ href: "/", label: t("nav.backToMenu") }}>
      <div className="max-w-md pt-8">
        {/* The forms read the URL (`?next=`, `?token=`), which is only known per request. */}
        <Suspense fallback={<FormSkeleton fields={fields} />}>{form}</Suspense>
        {guestNote && (
          <p className="mt-10 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
            {t("auth.noAccountNeeded")}{" "}
            <Link href="/" className="font-semibold text-ink underline underline-offset-2">
              {t("nav.seeMenu")}
            </Link>
          </p>
        )}
      </div>
    </PageShell>
  );
}

export function FormSkeleton({ fields }: { fields: number }) {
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
