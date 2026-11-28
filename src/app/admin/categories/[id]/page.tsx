import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/category-form";
import { AdminPage } from "@/components/admin/page";
import { Badge } from "@/components/ui/badge";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getCategoryAdmin } from "@/server/services/categories";

export const metadata: Metadata = { title: "Catégorie" };

export default async function CategoryEditPage({ params }: PageProps<"/admin/categories/[id]">) {
  const category = await loadForEdit(await resolveEditId(params), getCategoryAdmin);
  return (
    <AdminPage
      title={category?.name ?? "Nouvelle catégorie"}
      back={{ href: "/admin/categories", label: "Catégories" }}
      badge={category && !category.isActive && <Badge>Masquée</Badge>}
    >
      <CategoryForm key={category?.updatedAt.toISOString() ?? "new"} category={category} />
    </AdminPage>
  );
}
