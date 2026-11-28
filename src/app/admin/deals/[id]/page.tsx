import { DealForm } from "@/components/admin/deal-form";
import { loadForEdit, resolveEditId } from "@/server/admin-params";
import { getDealAdmin } from "@/server/services/deals";
import { listProductsAdmin } from "@/server/services/products";

export default async function DealEditPage({ params }: PageProps<"/admin/deals/[id]">) {
  const [deal, products] = await Promise.all([
    resolveEditId(params).then((id) => loadForEdit(id, getDealAdmin)),
    listProductsAdmin(),
  ]);
  return (
    <div className="space-y-3">
      <h1>{deal ? "Modifier l'offre" : "Nouvelle offre"}</h1>
      <DealForm deal={deal} products={products.map((p) => ({ id: p.id, name: p.name }))} />
    </div>
  );
}
