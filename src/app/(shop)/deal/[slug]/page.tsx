import { notFound } from "next/navigation";
import { CloudImage } from "@/components/cloud-image";
import { DealConfigurator } from "@/components/shop/deal-configurator";
import { formatMAD } from "@/lib/money";
import { isDealLive } from "@/lib/menu";
import { getDealBySlug } from "@/server/services/menu";

export default async function DealPage({ params }: PageProps<"/deal/[slug]">) {
  const deal = await getDealBySlug((await params).slug);
  if (!deal || !isDealLive(deal)) notFound();
  return (
    <div className="space-y-4">
      <CloudImage publicId={deal.imagePublicId} alt={deal.name} width={672} height={400} sizes="100vw" className="h-56 w-full rounded-xl" />
      <div>
        <h1>{deal.name}</h1>
        {deal.description && <p className="text-neutral-600">{deal.description}</p>}
        <p className="font-semibold">{formatMAD(deal.price)}</p>
      </div>
      <DealConfigurator deal={deal} />
    </div>
  );
}
