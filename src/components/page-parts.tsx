import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";

/** A titled block of a page; `aside` sits at the end of the title line (a count, a link). */
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="pt-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {aside && <div className="text-sm text-muted-foreground">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** Icon-led detail row (address, payment…), meant to be stacked in a divided card. */
export function InfoRow({ icon, title, children, end }: { icon: ReactNode; title: string; children?: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 py-3.5">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{title}</p>
        {children && <div className="mt-0.5 whitespace-pre-line break-words text-sm leading-snug text-muted-foreground">{children}</div>}
      </div>
      {end}
    </div>
  );
}

/** Fixed bottom action area that fades the page out beneath it; only its content takes taps. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-background via-background/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
      <div className="pointer-events-auto mx-auto max-w-2xl *:shadow-lg *:shadow-black/10">{children}</div>
    </div>
  );
}

/** Centred spinner for a region that is loading and has no better-shaped placeholder. */
export function Loading() {
  return (
    <div className="grid place-items-center py-16 text-muted-foreground">
      <Spinner className="size-6" />
    </div>
  );
}
