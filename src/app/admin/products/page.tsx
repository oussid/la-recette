import { AdminList } from "@/components/admin/admin-list";
import { formatMAD } from "@/lib/money";
import { listProductsAdmin } from "@/server/services/products";

export default async function ProductsPage() {
  const rows = await listProductsAdmin();
  return (
    <AdminList
      title="Products"
      baseHref="/admin/products"
      rows={rows.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.category.name} · ${formatMAD(p.basePrice)}${p.isAvailable ? "" : " · sold out"}`,
        muted: !p.isActive,
      }))}
    />
  );
}
