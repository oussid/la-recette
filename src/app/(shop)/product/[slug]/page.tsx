import { notFound } from "next/navigation";
import { CloudImage } from "@/components/cloud-image";
import { ProductConfigurator } from "@/components/shop/product-configurator";
import { formatMAD } from "@/lib/money";
import { getProductBySlug } from "@/server/services/menu";

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  return (
    <div className="space-y-4">
      <CloudImage publicId={product.imagePublicId} alt={product.name} width={672} height={400} sizes="100vw" className="h-56 w-full rounded-xl" />
      <div>
        <h1>{product.name}</h1>
        {product.description && <p className="text-neutral-600">{product.description}</p>}
        <p className="font-semibold">{formatMAD(product.basePrice)}</p>
      </div>
      <ProductConfigurator product={product} />
    </div>
  );
}
