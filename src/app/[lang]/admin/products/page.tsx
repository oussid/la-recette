import { ProductList } from "@/components/admin/product-list";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { listCategoriesAdmin } from "@/server/services/categories";
import { listProductsAdmin } from "@/server/services/products";

export const generateMetadata = pageTitle("products");

export default async function ProductsPage({ searchParams }: PageProps<"/[lang]/admin/products">) {
  const [products, categories, { category }, i18n] = await Promise.all([listProductsAdmin(), listCategoriesAdmin(), searchParams, getI18n()]);
  const { t } = i18n;
  return (
    <AdminPage
      title={t("meta.titles.products")}
      description={t("admin.products.description")}
      actions={
        <Button asChild>
          <Link href="/admin/products/new">
            <PlusIcon />
            {t("admin.products.new")}
          </Link>
        </Button>
      }
    >
      <ProductList
        initialCategory={typeof category === "string" ? category : undefined}
        categories={categories.map((c) => ({ id: c.id, name: i18n.name(c) }))}
        products={products.map((p) => ({
          id: p.id,
          name: i18n.name(p),
          description: i18n.name(p, "description"),
          basePrice: p.basePrice,
          imagePublicId: p.imagePublicId,
          isActive: p.isActive,
          isAvailable: p.isAvailable,
          sectionCount: p.sections.length,
          categoryId: p.categoryId,
        }))}
      />
    </AdminPage>
  );
}
