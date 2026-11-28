import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { AppShell } from "@/components/layout/app-shell";
import { Loading } from "@/components/page-parts";
import { requireAdmin } from "@/server/auth/session";

/** Children only render after the admin check; every admin service re-checks too. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell>
      <div className="space-y-4">
        <AdminNav />
        <Suspense fallback={<Loading />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </AppShell>
  );
}
