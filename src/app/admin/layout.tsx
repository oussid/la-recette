import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ListPageSkeleton } from "@/components/admin/page";
import { AdminShell } from "@/components/admin/shell/admin-shell";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { template: "%s · Admin", default: "Admin" },
  robots: { index: false, follow: false },
};

/** Children only render after the admin check; every admin service re-checks too. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<ListPageSkeleton />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </AdminShell>
  );
}
