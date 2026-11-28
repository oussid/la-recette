import { CloudImage } from "@/components/cloud-image";
import { DishIcon } from "@/components/icons";
import { cx } from "@/lib/text";

/**
 * Square-ish dish photo with a neutral placeholder when there is none. Size and shape
 * come from `className`; `px` is the rendered width, for the responsive source.
 */
export function ItemThumb({
  imagePublicId,
  px,
  className,
  eager = false,
  dimmed = false,
}: {
  imagePublicId: string | null;
  px: number;
  className?: string;
  eager?: boolean;
  dimmed?: boolean;
}) {
  return (
    <div className={cx("shrink-0 overflow-hidden bg-surface-2", dimmed && "opacity-50 grayscale", className)}>
      {imagePublicId ? (
        <CloudImage
          publicId={imagePublicId}
          alt=""
          width={px}
          height={px}
          sizes={`${px}px`}
          loading={eager ? "eager" : "lazy"}
          className="size-full"
        />
      ) : (
        <div className="grid size-full place-items-center text-muted/60">
          <DishIcon className="size-8" />
        </div>
      )}
    </div>
  );
}
