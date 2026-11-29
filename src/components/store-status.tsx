"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { statusLabel, type StoreStatus } from "@/lib/opening-hours";
import { cn } from "@/lib/utils";

const DOT = { open: "bg-green-400", paused: "bg-amber-400", closed: "bg-red-400" } as const;

/** A coloured dot and a short line, on ink panels (the store hero, the admin preview). */
export function StatusPill({ tone, className, children }: { tone: keyof typeof DOT; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white ring-1 ring-white/10",
        className,
      )}
    >
      <span aria-hidden className={cn("size-2 rounded-full", DOT[tone])} />
      {children}
    </span>
  );
}

/** Whether customers can order now: "Ouvert jusqu'à 23h", "Fermé · ouvre demain à 12h"… */
export function StoreStatusPill({ status, className }: { status: StoreStatus; className?: string }) {
  const i18n = useI18n();
  return (
    <StatusPill tone={status.open ? "open" : status.reason} className={className}>
      {statusLabel(status, i18n)}
    </StatusPill>
  );
}
