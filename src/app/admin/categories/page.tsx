import type { Metadata } from "next";
import Link from "next/link";
import { CategoryList } from "@/components/admin/category-list";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { listCategoriesAdmin } from "@/server/services/categories";

export const metadata: Metadata = { title: "Catégories" };

export default async function CategoriesPage() {
  const categories = await listCategoriesAdmin();
  return (
    <AdminPage
      title="Catégories"
      description="Les rubriques de la carte, dans l'ordre où le client les voit."
      actions={
        <Button asChild>
          <Link href="/admin/categories/new">
            <PlusIcon />
            Nouvelle catégorie
          </Link>
        </Button>
      }
    >
      <CategoryList
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          imagePublicId: c.imagePublicId,
          isActive: c.isActive,
          productCount: c.productCount,
        }))}
      />
    </AdminPage>
  );
}
