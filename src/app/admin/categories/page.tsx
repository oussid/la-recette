import { AdminList } from "@/components/admin/admin-list";
import { listCategoriesAdmin } from "@/server/services/categories";

export default async function CategoriesPage() {
  const rows = await listCategoriesAdmin();
  return (
    <AdminList
      title="Catégories"
      baseHref="/admin/categories"
      rows={rows.map((c) => ({ id: c.id, title: c.name, subtitle: `/${c.slug}`, muted: !c.isActive }))}
    />
  );
}
