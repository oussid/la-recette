import type { ReactNode } from "react";
import { ForwardIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { GuardedLink } from "../shell/unsaved-changes";

/** A white card of divided rows. */
export function EntityList({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">{children}</ul>
  );
}

/** A titled run of rows (products of one category…), its count at the end. */
export function ListGroup({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-baseline justify-between gap-3 px-1 text-sm font-semibold text-muted-foreground">
        <span className="truncate">{title}</span>
        {count !== undefined && <span className="tabular-nums">{count}</span>}
      </h2>
      <EntityList>{children}</EntityList>
    </section>
  );
}

/**
 * One record in a list. The title links to its page and its hit area covers the whole
 * row; `trailing` controls (switches, menus) sit above it so they act without navigating.
 */
export function EntityRow({
  href,
  thumb,
  title,
  meta,
  badges,
  trailing,
}: {
  href: string;
  thumb?: ReactNode;
  title: string;
  meta?: ReactNode;
  badges?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <li className="group relative flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-muted/50 has-[[data-row-link]:focus-visible]:bg-muted/60 has-[[data-row-link]:focus-visible]:ring-2 has-[[data-row-link]:focus-visible]:ring-inset has-[[data-row-link]:focus-visible]:ring-ring">
      {thumb}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <GuardedLink href={href} data-row-link className="min-w-0 truncate font-semibold outline-none after:absolute after:inset-0">
            {title}
          </GuardedLink>
          {badges}
        </div>
        {meta && <div className="mt-0.5 truncate text-sm text-muted-foreground">{meta}</div>}
      </div>
      {trailing && <div className="relative z-10 flex shrink-0 items-center gap-1">{trailing}</div>}
      <ForwardIcon
        aria-hidden
        className={cn(
          "hidden text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 sm:block",
          trailing && "sm:hidden",
        )}
      />
    </li>
  );
}

/** "·"-joined meta line that skips empty parts. */
export const metaLine = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ");
