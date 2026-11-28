import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { AdminPage } from "@/components/admin/page";
import { EmptyState } from "@/components/empty-state";
import { CategoriesIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { listCategoriesAdmin } from "@/server/services/categories";
import { listModifierGroupsAdmin } from "@/server/services/modifiers";
import { getProductAdmin } from "@/server/services/products";

export const metadata: Metadata = { title: "Produit" };

const back = { href: "/admin/products", label: "Produits" };

export default async function ProductEditPage({ params }: PageProps<"/admin/products/[id]">) {
  const [product, categories, groups] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getProductAdmin)),
    listCategoriesAdmin(),
    listModifierGroupsAdmin(),
  ]);

  if (!categories.length) {
    return (
      <AdminPage title="Nouveau produit" back={back}>
        <div className="rounded-2xl bg-card ring-1 ring-border">
          <EmptyState
            icon={<CategoriesIcon />}
            title="Créez d'abord une catégorie"
            action={
              <Button asChild>
                <Link href="/admin/categories/new">Créer une catégorie</Link>
              </Button>
            }
          >
            Chaque produit est rangé dans une catégorie de la carte (Burgers, Boissons…).
          </EmptyState>
        </div>
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title={product?.name ?? "Nouveau produit"}
      back={back}
      badge={
        product && (
          <>
            {!product.isActive && <Badge>Masqué</Badge>}
            {!product.isAvailable && <Badge variant="amber">Épuisé</Badge>}
          </>
        )
      }
    >
      {/* Remounts with the stored data after each save (fresh ids, consumed upload). */}
      <ProductForm key={product?.updatedAt.toISOString() ?? "new"} product={product} categories={categories} groups={groups} />
    </AdminPage>
  );
}
