import Link from "next/link";
import type { ReactNode } from "react";
import { CollapsingHeader } from "@/components/collapsing-header";
import { ActionPill } from "@/components/header-bar";
import { ChevronLeftIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export type BackLink = { href: string; label: string };

/**
 * Frame of the customer pages besides the menu and items, Glovo-style: a back button over
 * a large title, which moves into the frosted header once scrolled by. Everything here is
 * static, so pages put request-time content in `children` behind their own Suspense and
 * the frame shows instantly. `end` holds header actions, if the page wants them.
 */
export function PageShell({
  title,
  subtitle,
  back,
  end,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  back: BackLink;
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <CollapsingHeader
        start={
          <ActionPill>
            <IconButton asChild label={back.label}>
              <Link href={back.href}>
                <ChevronLeftIcon />
              </Link>
            </IconButton>
          </ActionPill>
        }
        title={<p className="truncate font-bold">{title}</p>}
        end={end}
      >
        <div className="mx-auto max-w-2xl px-4 pt-[calc(var(--header-h)+0.75rem)]">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
        </div>
      </CollapsingHeader>
      <main className="mx-auto max-w-2xl px-4 pb-36">{children}</main>
    </>
  );
}

/** Stand-in for a page body while it streams: a few blocks shaped like sections and cards. */
export function PageBodySkeleton({ label }: { label: string }) {
  return (
    <div aria-busy aria-label={label} className="space-y-3 pt-8">
      <Skeleton className="h-6 w-40 rounded-md" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-24 rounded-2xl" />
      ))}
    </div>
  );
}
