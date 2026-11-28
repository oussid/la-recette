import type { Metadata } from "next";
import { DealForm } from "@/components/admin/deal-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { listCategoriesAdmin } from "@/server/services/categories";
import { getDealAdmin } from "@/server/services/deals";
import { listProductsAdmin } from "@/server/services/products";

export const metadata: Metadata = { title: "Offre" };

export default async function DealEditPage({ params }: PageProps<"/admin/deals/[id]">) {
  const [deal, products, categories] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getDealAdmin)),
    listProductsAdmin(),
    listCategoriesAdmin(),
  ]);
  // Menu order: by category, then each product's own order (the sort is stable).
  const rank = new Map(categories.map((c, i) => [c.id, i]));
  const pickable = products
    .toSorted((a, b) => (rank.get(a.categoryId) ?? 0) - (rank.get(b.categoryId) ?? 0))
    .map((p) => ({
      id: p.id,
      name: p.name,
      categoryName: p.category.name,
      basePrice: p.basePrice,
      orderable: p.isActive && p.isAvailable && p.category.isActive,
    }));

  return (
    <AdminPage
      title={deal?.name ?? "Nouvelle offre"}
      back={{ href: "/admin/deals", label: "Offres" }}
      badge={deal && !deal.isActive && <Badge>Masquée</Badge>}
    >
      <DealForm key={deal?.updatedAt.toISOString() ?? "new"} deal={deal} products={pickable} />
    </AdminPage>
  );
}
