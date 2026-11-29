import { cache } from "react";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { countPendingOrdersAdmin } from "@/server/services/orders";

/** One count per request, shared by the sidebar and the tab bar. */
const pendingCount = cache(countPendingOrdersAdmin);

/**
 * How many orders wait for a confirmation; nothing when none. Refreshes with the page
 * (the orders queue auto-refreshes). Render behind a Suspense boundary.
 */
export async function PendingOrdersBadge({ variant }: { variant: "sidebar" | "tab" }) {
  const [n, { t }] = await Promise.all([pendingCount(), getI18n()]);
  if (!n) return null;
  return (
    <span
      aria-label={t("admin.pending", { count: n })}
      className={cn(
        "grid min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
        variant === "sidebar" ? "h-5 bg-brand text-ink" : "h-[1.125rem] bg-destructive text-[0.6875rem] text-white ring-2 ring-white",
      )}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}
