import type { ReactNode } from "react";
import { CloudImage } from "@/components/cloud-image";
import { CollapsingHeader } from "@/components/collapsing-header";
import { DiscountedPrice } from "@/components/discounted-price";
import { ActionPill } from "@/components/header-bar";
import { CloseIcon } from "@/components/icons";
import { HeaderActions } from "@/components/layout/header-actions";
import { ItemThumb } from "@/components/menu/item-thumb";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";
import { menuItemHref, type DealPricing } from "@/lib/menu";
import { ImageLightbox } from "./image-lightbox";

export type ItemSummary = {
  type: "product" | "deal";
  id: string;
  name: string;
  /** For a deal, its cheapest combination after the reduction. */
  price: number;
  /** Set for deals only. */
  deal?: DealPricing;
  description: string | null;
  imagePublicId: string | null;
};

/**
 * Product/deal page, Glovo-style: photo under a transparent header with a close button,
 * which turns frosted with the item name once the intro has scrolled by. `children`
 * (configurator, suggestions) follow the intro.
 */
export async function ItemPage({ item, children }: { item: ItemSummary; children: ReactNode }) {
  const { t } = await getI18n();
  return (
    <>
      <CollapsingHeader
        start={
          <ActionPill>
            <IconButton asChild label={t("nav.backToMenu")}>
              <Link href={menuItemHref(item.type, item.id)}>
                <CloseIcon />
              </Link>
            </IconButton>
          </ActionPill>
        }
        title={<p className="truncate font-bold">{item.name}</p>}
        end={<HeaderActions />}
      >
        <ItemHero item={item} />
        <ItemIntro item={item} />
      </CollapsingHeader>
      <main className="mx-auto max-w-2xl px-4 pb-36">{children}</main>
    </>
  );
}

function ItemHero({ item: { name, imagePublicId } }: { item: ItemSummary }) {
  if (!imagePublicId) {
    return <ItemThumb imagePublicId={null} px={672} className="mx-auto h-44 max-w-2xl sm:rounded-b-3xl" />;
  }
  return (
    <div className="relative mx-auto max-w-2xl overflow-hidden bg-muted sm:rounded-b-3xl">
      <CloudImage
        publicId={imagePublicId}
        alt={name}
        width={1344}
        height={1008}
        sizes="(min-width: 672px) 672px, 100vw"
        loading="eager"
        fetchPriority="high"
        className="aspect-4/3 max-h-[60vh] w-full"
      />
      <ImageLightbox publicId={imagePublicId} alt={name} />
    </div>
  );
}

async function ItemIntro({ item: { name, price, deal, description } }: { item: ItemSummary }) {
  const { t, money } = await getI18n();
  return (
    <div className="mx-auto max-w-2xl px-4 pt-5">
      {deal && (
        <Badge variant="brand" className="mb-2">
          {t("item.offer")}
        </Badge>
      )}
      <h1 className="text-2xl font-bold leading-tight tracking-tight">{name}</h1>
      <p className="mt-1.5 text-lg font-semibold tabular-nums">
        {deal ? (
          <DiscountedPrice price={price} original={deal.originalPrice} percent={deal.percent} from={deal.from} />
        ) : (
          money(price)
        )}
      </p>
      {description && <p className="mt-2 whitespace-pre-line leading-snug text-muted-foreground">{description}</p>}
    </div>
  );
}
