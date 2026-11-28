import Image from "next/image";
import logo from "@/assets/brand/logo.webp";
import { RESTAURANT } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

/**
 * The restaurant's logo (it spells out the name, so `alt` defaults to it). Served as-is:
 * the asset is already web-sized, and the Cloudinary loader only handles uploaded photos.
 */
export function BrandLogo({ className, preload }: { className?: string; preload?: boolean }) {
  return <Image src={logo} alt={RESTAURANT.name} unoptimized preload={preload} className={cn("h-auto select-none", className)} />;
}

/** Small logo on an ink disc, so the white chef's hat reads on light headers. Decorative: a name sits next to it. */
export function BrandBadge({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-ink p-0.5", className)}>
      <Image src={logo} alt="" unoptimized className="size-full" />
    </span>
  );
}

/** Soft yellow glow in the top-right corner of an ink panel; the panel must be `relative overflow-hidden`. */
export function BrandGlow() {
  return <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" />;
}
