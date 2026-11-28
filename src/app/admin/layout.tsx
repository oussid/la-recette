import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Loading } from "@/components/ui";
import { MODIFIER_KIND_LABELS, MODIFIER_KINDS } from "@/lib/modifier-kinds";
import { requireAdmin } from "@/server/auth/session";

const links = [
  ["/admin/orders", "Commandes"],
  ["/admin/categories", "Catégories"],
  ["/admin/products", "Produits"],
  ...MODIFIER_KINDS.map((k) => [`/admin/modifiers/${k}`, MODIFIER_KIND_LABELS[k]]),
  ["/admin/deals", "Offres"],
] as const;

/** Children only render after the admin check; every admin service re-checks too. */
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell>
      <div className="space-y-4">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="shrink-0 rounded-full bg-surface-2 px-3 py-1.5 font-medium transition-colors hover:bg-line">
              {label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<Loading />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </AppShell>
  );
}
