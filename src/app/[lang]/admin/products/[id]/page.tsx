import { ProductForm } from "@/components/admin/product-form";
import { AdminPage } from "@/components/admin/page";
import { EmptyState } from "@/components/empty-state";
import { CategoriesIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { listCategoriesAdmin } from "@/server/services/categories";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";
import { getProductAdmin } from "@/server/services/products";

export const generateMetadata = pageTitle("product");

export default async function ProductEditPage({ params }: PageProps<"/[lang]/admin/products/[id]">) {
  const [product, categories, groups, i18n] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getProductAdmin)),
    listCategoriesAdmin(),
    listModifierGroupsAdmin(),
    getI18n(),
  ]);
  const { t, messages } = i18n;
  const back = { href: "/admin/products", label: messages.admin.nav.sections.products };

  if (!categories.length) {
    return (
      <AdminPage title={t("admin.products.new")} back={back}>
        <div className="rounded-2xl bg-card ring-1 ring-border">
          <EmptyState
            icon={<CategoriesIcon />}
            title={t("admin.products.needCategory")}
            action={
              <Button asChild>
                <Link href="/admin/categories/new">{t("admin.categories.create")}</Link>
              </Button>
            }
          >
            {t("admin.products.needCategoryHint")}
          </EmptyState>
        </div>
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title={product ? i18n.name(product) : t("admin.products.new")}
      back={back}
      badge={
        product && (
          <>
            {!product.isActive && <Badge>{t("admin.list.hiddenBadge")}</Badge>}
            {!product.isAvailable && <Badge variant="amber">{t("admin.list.soldOut")}</Badge>}
          </>
        )
      }
    >
      {/* Remounts with the stored data after each save (fresh ids, consumed upload). */}
      <ProductForm
        key={product?.updatedAt.toISOString() ?? "new"}
        product={product}
        categories={categories.map((c) => ({ id: c.id, name: i18n.name(c) }))}
        groups={groups}
      />
    </AdminPage>
  );
}
