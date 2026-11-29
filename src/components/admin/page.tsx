import type { ReactNode } from "react";
import { BackIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { getI18n } from "@/i18n/server";
import { GuardedLink } from "./shell/unsaved-changes";

export type BackLink = { href: string; label: string };

/**
 * The frame of every admin page: a back link to the parent list, the title with an
 * optional status badge, a line of context, and the page's main actions at the end.
 */
export function AdminPage({
  title,
  description,
  back,
  badge,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  back?: BackLink;
  badge?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header>
        {back && (
          <GuardedLink
            href={back.href}
            className="-ms-1 mb-2 inline-flex items-center gap-0.5 rounded-lg py-1 ps-0.5 pe-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <BackIcon className="size-4" />
            {back.label}
          </GuardedLink>
        )}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
              {badge}
            </div>
            {description && <div className="mt-1 text-muted-foreground">{description}</div>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </header>
      {children}
    </div>
  );
}

/** Shell of a page while it streams: a title line, then `children` shaped like the content. */
function PageSkeleton({ label, back, children }: { label: string; back?: boolean; children: ReactNode }) {
  return (
    <div aria-busy aria-label={label} className="space-y-6">
      <div>
        {back && <Skeleton className="mb-3 h-4 w-24" />}
        <Skeleton className="h-8 w-56 rounded-lg" />
      </div>
      {children}
    </div>
  );
}

/** A toolbar, then a card of rows. */
export async function ListPageSkeleton() {
  const { t } = await getI18n();
  return (
    <PageSkeleton label={t("admin.loading")}>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 p-4">
            <Skeleton className="size-12 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}

/** A main column of sections next to an aside, like the entity forms. */
export async function FormPageSkeleton({ label }: { label?: "loadingSettings" }) {
  const { t } = await getI18n();
  return (
    <PageSkeleton label={t(`admin.${label ?? "loading"}`)} back>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Skeleton className="h-80 rounded-2xl bg-card ring-1 ring-border" />
          <Skeleton className="h-48 rounded-2xl bg-card ring-1 ring-border" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-2xl bg-card ring-1 ring-border" />
          <Skeleton className="h-40 rounded-2xl bg-card ring-1 ring-border" />
        </div>
      </div>
    </PageSkeleton>
  );
}

/** Stat tiles, filters, then order cards. */
export async function OrdersPageSkeleton() {
  const { t } = await getI18n();
  return (
    <PageSkeleton label={t("admin.loadingOrders")}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl bg-card ring-1 ring-border" />
        ))}
      </div>
      <Skeleton className="h-9 w-3/4 rounded-full" />
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-2xl bg-card ring-1 ring-border" />
        ))}
      </div>
    </PageSkeleton>
  );
}
