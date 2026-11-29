import type { ComponentProps, ReactNode, Ref } from "react";
import { ForwardIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { GuardedLink } from "../shell/unsaved-changes";

/** A white card of divided rows. */
export function EntityList({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={cn("divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border", className)} {...props} />;
}

/** A titled run of rows (products of one category…), its count at the end. */
export function ListGroup({
  title,
  count,
  list,
  children,
}: {
  title: string;
  count?: number;
  /** Stands in for the plain list of `children`, e.g. a sortable one. */
  list?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-baseline justify-between gap-3 px-1 text-sm font-semibold text-muted-foreground">
        <span className="truncate">{title}</span>
        {count !== undefined && <span className="tabular-nums">{count}</span>}
      </h2>
      {list ?? <EntityList>{children}</EntityList>}
    </section>
  );
}

/**
 * One record in a list. The title links to its page and its hit area covers the whole
 * row; `trailing` controls (switches, menus) and the drag `handle` sit above it so they act
 * without navigating. A `dragging` row lifts off the list.
 */
export function EntityRow({
  ref,
  handle,
  dragging = false,
  href,
  thumb,
  title,
  meta,
  badges,
  trailing,
}: {
  ref?: Ref<HTMLLIElement>;
  /** The grip that drags the row, at its start. */
  handle?: ReactNode;
  dragging?: boolean;
  href: string;
  thumb?: ReactNode;
  title: string;
  meta?: ReactNode;
  badges?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <li
      ref={ref}
      data-dragging={dragging || undefined}
      className={cn(
        "group relative flex items-center gap-3.5 px-4 py-3 transition-[background-color,box-shadow] hover:bg-muted/50 has-[[data-row-link]:focus-visible]:bg-muted/60 has-[[data-row-link]:focus-visible]:ring-2 has-[[data-row-link]:focus-visible]:ring-inset has-[[data-row-link]:focus-visible]:ring-ring",
        handle && "ps-2",
        "data-dragging:z-20 data-dragging:rounded-xl data-dragging:bg-card data-dragging:shadow-xl data-dragging:ring-1 data-dragging:ring-primary/25 data-dragging:hover:bg-card",
      )}
    >
      {handle}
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
