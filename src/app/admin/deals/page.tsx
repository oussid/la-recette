import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DealList } from "@/components/admin/deal-list";
import { scheduleRange } from "@/components/admin/deal-schedule";
import { AdminPage } from "@/components/admin/page";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { dealSchedule } from "@/lib/menu";
import { listDealsAdmin } from "@/server/services/deals";

export const metadata: Metadata = { title: "Offres" };

export default async function DealsPage() {
  const deals = await listDealsAdmin();
  await connection(); // schedules are placed against the time of the request
  const now = new Date();
  return (
    <AdminPage
      title="Offres"
      description="Les menus à prix réduit, avec leurs dates de validité."
      actions={
        <Button asChild>
          <Link href="/admin/deals/new">
            <PlusIcon />
            Nouvelle offre
          </Link>
        </Button>
      }
    >
      <DealList
        deals={deals.map((d) => ({
          id: d.id,
          name: d.name,
          discountPercent: d.discountPercent,
          imagePublicId: d.imagePublicId,
          isActive: d.isActive,
          schedule: dealSchedule(d, now),
          range: scheduleRange(d.startsAt, d.endsAt),
        }))}
      />
    </AdminPage>
  );
}
