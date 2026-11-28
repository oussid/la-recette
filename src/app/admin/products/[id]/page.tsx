import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/components/admin/product-form";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { listCategoriesAdmin } from "@/server/services/categories";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";
import { getProductAdmin } from "@/server/services/products";

export default async function ProductEditPage({ params }: PageProps<"/admin/products/[id]">) {
  const [product, categories, groups] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getProductAdmin)),
    listCategoriesAdmin(),
    listModifierGroupsAdmin(),
  ]);
  if (!categories.length) {
    return (
      <Button asChild>
        <Link href="/admin/categories/new">Créez d&apos;abord une catégorie</Link>
      </Button>
    );
  }
  return (
    <div className="space-y-3">
      <h1>{product ? "Modifier le produit" : "Nouveau produit"}</h1>
      <ProductForm product={product} categories={categories} groups={groups} />
    </div>
  );
}
