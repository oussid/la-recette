import { DealForm } from "@/components/admin/deal-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { getI18n, pageTitle } from "@/i18n/server";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { listCategoriesAdmin } from "@/server/services/categories";
import { getDealAdmin } from "@/server/services/deals";
import { listProductsAdmin } from "@/server/services/products";

export const generateMetadata = pageTitle("deal");

export default async function DealEditPage({ params }: PageProps<"/[lang]/admin/deals/[id]">) {
  const [deal, products, categories, i18n] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getDealAdmin)),
    listProductsAdmin(),
    listCategoriesAdmin(),
    getI18n(),
  ]);
  const { t, messages } = i18n;
  // Menu order: by category, then each product's own order (the sort is stable).
  const rank = new Map(categories.map((c, i) => [c.id, i]));
  const pickable = products
    .toSorted((a, b) => (rank.get(a.categoryId) ?? 0) - (rank.get(b.categoryId) ?? 0))
    .map((p) => ({
      id: p.id,
      name: i18n.name(p),
      categoryName: i18n.name(p.category),
      basePrice: p.basePrice,
      orderable: p.isActive && p.isAvailable && p.category.isActive,
    }));

  return (
    <AdminPage
      title={deal ? i18n.name(deal) : t("admin.deals.new")}
      back={{ href: "/admin/deals", label: messages.admin.nav.sections.deals }}
      badge={deal && !deal.isActive && <Badge>{t("admin.list.hiddenBadgeFeminine")}</Badge>}
    >
      <DealForm key={deal?.updatedAt.toISOString() ?? "new"} deal={deal} products={pickable} />
    </AdminPage>
  );
}
