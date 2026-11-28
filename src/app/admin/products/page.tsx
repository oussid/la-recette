import type { Metadata } from "next";
import Link from "next/link";
import { ProductList } from "@/components/admin/product-list";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { listCategoriesAdmin } from "@/server/services/categories";
import { listProductsAdmin } from "@/server/services/products";

export const metadata: Metadata = { title: "Produits" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const [products, categories, { category }] = await Promise.all([listProductsAdmin(), listCategoriesAdmin(), searchParams]);
  return (
    <AdminPage
      title="Produits"
      description="Les plats de la carte. Marquez un produit épuisé d'un geste quand il vient à manquer."
      actions={
        <Button asChild>
          <Link href="/admin/products/new">
            <PlusIcon />
            Nouveau produit
          </Link>
        </Button>
      }
    >
      <ProductList
        initialCategory={typeof category === "string" ? category : undefined}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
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
