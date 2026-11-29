import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getI18n } from "@/i18n/server";
import { ListPageSkeleton } from "@/components/admin/page";
import { AdminShell } from "@/components/admin/shell/admin-shell";
import { requireAdmin } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  const admin = t("meta.titles.admin");
  return { title: { template: `%s · ${admin}`, default: admin }, robots: { index: false, follow: false } };
}

/** Children only render after the admin check; every admin service re-checks too. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<ListPageSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </AdminShell>
  );
}
