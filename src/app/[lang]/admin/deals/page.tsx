import { connection } from "next/server";
import { DealList } from "@/components/admin/deal-list";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n, pageTitle } from "@/i18n/server";
import { dealSchedule, scheduleRange } from "@/lib/menu";
import { listDealsAdmin } from "@/server/services/deals";

export const generateMetadata = pageTitle("deals");

export default async function DealsPage() {
  const [deals, i18n] = await Promise.all([listDealsAdmin(), getI18n()]);
  const { t } = i18n;
  await connection(); // schedules are placed against the time of the request
  const now = new Date();
  return (
    <AdminPage
      title={t("meta.titles.deals")}
      description={t("admin.deals.description")}
      actions={
        <Button asChild>
          <Link href="/admin/deals/new">
            <PlusIcon />
            {t("admin.deals.new")}
          </Link>
        </Button>
      }
    >
      <DealList
        deals={deals.map((d) => ({
          id: d.id,
          name: i18n.name(d),
          discountPercent: d.discountPercent,
          imagePublicId: d.imagePublicId,
          isActive: d.isActive,
          schedule: dealSchedule(d, now),
          range: scheduleRange(d, i18n),
        }))}
      />
    </AdminPage>
  );
}
