import { CategoryList } from "@/components/admin/category-list";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { listCategoriesAdmin } from "@/server/services/categories";

export const generateMetadata = pageTitle("categories");

export default async function CategoriesPage() {
  const [categories, i18n] = await Promise.all([listCategoriesAdmin(), getI18n()]);
  const { t } = i18n;
  return (
    <AdminPage
      title={t("meta.titles.categories")}
      description={t("admin.categories.description")}
      actions={
        <Button asChild>
          <Link href="/admin/categories/new">
            <PlusIcon />
            {t("admin.categories.new")}
          </Link>
        </Button>
      }
    >
      <CategoryList
        categories={categories.map((c) => ({
          id: c.id,
          name: i18n.name(c),
          imagePublicId: c.imagePublicId,
          isActive: c.isActive,
          productCount: c.productCount,
        }))}
      />
    </AdminPage>
  );
}
