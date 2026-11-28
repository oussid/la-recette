import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DealConfigurator } from "@/components/item/deal-configurator";
import { ItemPage } from "@/components/item/item-page";
import { ItemPageSkeleton } from "@/components/item/item-page-skeleton";
import { ItemSuggestions, SuggestionsSkeleton } from "@/components/item/item-suggestions";
import { isDealLive } from "@/lib/menu";
import { dealPriceRange, dealSlotPrices } from "@/lib/pricing";
import { getDealBySlug } from "@/server/services/menu";

type Params = PageProps<"/deal/[slug]">["params"];

/** The slug is only known per request, so the page streams behind its skeleton. */
export default function DealPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ItemPageSkeleton />}>
      <Deal params={params} />
    </Suspense>
  );
}

async function Deal({ params }: { params: Params }) {
  const deal = await getDealBySlug((await params).slug);
  await connection(); // whether the deal is live depends on the current time
  if (!deal || !isDealLive(deal)) notFound();
  const range = dealPriceRange(deal.discountPercent, dealSlotPrices(deal, new Map(deal.products.map((p) => [p.id, p]))));
  if (!range) notFound(); // a slot has nothing left to order: the menu doesn't list it either
  return (
    <ItemPage
      item={{
        type: "deal",
        ...deal,
        price: range.min.price,
        deal: { originalPrice: range.min.original, percent: deal.discountPercent, from: !range.fixed },
      }}
    >
      <DealConfigurator deal={deal} />
      <Suspense fallback={<SuggestionsSkeleton />}>
        <ItemSuggestions type="deal" id={deal.id} />
      </Suspense>
    </ItemPage>
  );
}
