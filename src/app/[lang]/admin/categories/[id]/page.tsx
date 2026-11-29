import { CategoryForm } from "@/components/admin/category-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { getI18n, pageTitle } from "@/i18n/server";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getCategoryAdmin } from "@/server/services/categories";

export const generateMetadata = pageTitle("category");

export default async function CategoryEditPage({ params }: PageProps<"/[lang]/admin/categories/[id]">) {
  const [category, i18n] = await Promise.all([resolveEditId(params).then((id) => loadForEdit(id, getCategoryAdmin)), getI18n()]);
  const { t, messages } = i18n;
  return (
    <AdminPage
      title={category ? i18n.name(category) : t("admin.categories.new")}
      back={{ href: "/admin/categories", label: messages.admin.nav.sections.categories }}
      badge={category && !category.isActive && <Badge>{t("admin.list.hiddenBadgeFeminine")}</Badge>}
    >
      <CategoryForm key={category?.updatedAt.toISOString() ?? "new"} category={category} />
    </AdminPage>
  );
}
