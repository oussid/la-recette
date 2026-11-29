import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ItemPage } from "@/components/item/item-page";
import { ItemPageSkeleton } from "@/components/item/item-page-skeleton";
import { ItemSuggestions, SuggestionsSkeleton } from "@/components/item/item-suggestions";
import { ProductConfigurator } from "@/components/item/product-configurator";
import { getProductById } from "@/server/services/menu";

type Params = PageProps<"/[lang]/product/[id]">["params"];

/** The id is only known per request, so the page streams behind its skeleton. */
export default function ProductPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ItemPageSkeleton />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Params }) {
  const product = await getProductById((await params).id);
  if (!product) notFound();
  return (
    <ItemPage item={{ type: "product", ...product, price: product.basePrice }}>
      <ProductConfigurator product={product} />
      <Suspense fallback={<SuggestionsSkeleton />}>
        <ItemSuggestions type="product" id={product.id} />
      </Suspense>
    </ItemPage>
  );
}
