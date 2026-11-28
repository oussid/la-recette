import { RESTAURANT } from "@/lib/restaurant";
import { cx } from "@/lib/text";

const sizes = {
  sm: "size-9 rounded-xl text-sm",
  lg: "size-16 rounded-2xl text-2xl",
};

/** Yellow monogram tile: the restaurant's mark until a real logo exists. */
export function BrandMark({ size = "sm" }: { size?: keyof typeof sizes }) {
  const initials = RESTAURANT.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span aria-hidden className={cx("grid shrink-0 place-items-center bg-brand font-black tracking-tight text-ink", sizes[size])}>
      {initials}
    </span>
  );
}
