import { CategoryForm } from "@/components/admin/category-form";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getCategoryAdmin } from "@/server/services/categories";

export default async function CategoryEditPage({ params }: PageProps<"/admin/categories/[id]">) {
  const category = await loadForEdit(await resolveEditId(params), getCategoryAdmin);
  return (
    <div className="space-y-3">
      <h1>{category ? "Modifier la catégorie" : "Nouvelle catégorie"}</h1>
      <CategoryForm category={category} />
    </div>
  );
}
