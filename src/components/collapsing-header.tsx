"use client";

import { useRef, type ReactNode } from "react";
import { HeaderBar } from "@/components/header-bar";
import { useScrolledPast } from "@/lib/scroll";
import { cn } from "@/lib/utils";

/**
 * Sticky header laid over a hero: transparent at first, then frosted with `title`
 * once the hero has scrolled under it. `start` and `end` stay visible throughout.
 */
export function CollapsingHeader({
  start,
  title,
  end,
  children: hero,
}: {
  start?: ReactNode;
  title: ReactNode;
  end?: ReactNode;
  children: ReactNode;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const compact = useScrolledPast(sentinel);

  return (
    <>
      <HeaderBar elevated={compact}>
        {start}
        <div
          aria-hidden={!compact}
          className={cn("me-auto min-w-0 transition-opacity duration-200", compact ? "opacity-100" : "opacity-0")}
        >
          {title}
        </div>
        {end}
      </HeaderBar>

      {/* The hero slides under the transparent header; the sentinel trips when its bottom reaches the header. */}
      <div className="relative -mt-(--header-h)">
        {hero}
        <div ref={sentinel} aria-hidden className="absolute inset-x-0 bottom-(--header-h) h-px" />
      </div>
    </>
  );
}
