import { Suspense } from "react";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { ForwardIcon, ReceiptIcon, UserIcon } from "@/components/icons";
import { HeaderActions } from "@/components/layout/header-actions";
import { PageBodySkeleton, PageShell } from "@/components/layout/page-shell";
import { InfoRow, Section } from "@/components/page-parts";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";

export const generateMetadata = pageTitle("account");

export default async function AccountPage() {
  const { t, messages } = await getI18n();
  return (
    <PageShell
      title={t("nav.account")}
      subtitle={messages.auth.account.subtitle}
      back={{ href: "/", label: t("nav.backToMenu") }}
      end={<HeaderActions />}
    >
      <Suspense fallback={<PageBodySkeleton label={t("nav.account")} />}>
        <Account />
      </Suspense>
    </PageShell>
  );
}

async function Account() {
  const [user, { t, messages }] = await Promise.all([requireUser("/account"), getI18n()]);
  const copy = messages.auth.account;
  return (
    <>
      <Section title={copy.profile}>
        <Card className="py-0">
          <CardContent className="divide-y divide-border">
            <InfoRow icon={<UserIcon />} title={user.name}>
              <bdi>{user.email}</bdi>
            </InfoRow>
            <Link href="/orders" className="-mx-4 block px-4 transition-colors hover:bg-muted/50">
              <InfoRow icon={<ReceiptIcon />} title={t("nav.myOrders")} end={<ForwardIcon className="text-muted-foreground" />} />
            </Link>
          </CardContent>
        </Card>
      </Section>
      <Section title={copy.password}>
        <Card>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </Section>
    </>
  );
}
