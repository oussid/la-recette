import { AdminList } from "@/components/admin/admin-list";
import { formatMAD } from "@/lib/money";
import { listDealsAdmin } from "@/server/services/deals";

export default async function DealsPage() {
  const rows = await listDealsAdmin();
  return (
    <AdminList
      title="Offres"
      baseHref="/admin/deals"
      rows={rows.map((d) => ({ id: d.id, title: d.name, subtitle: formatMAD(d.price), muted: !d.isActive }))}
    />
  );
}
