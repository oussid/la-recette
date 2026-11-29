"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { signLabel, statusLabel, type StoreStatus } from "@/lib/opening-hours";
import { cn } from "@/lib/utils";

type Tone = "open" | "paused" | "closed";

const DOT = { open: "bg-green-400", paused: "bg-amber-400", closed: "bg-red-400" } as const satisfies Record<Tone, string>;

/** A coloured dot and a short line, on ink panels (the admin preview). */
export function StatusPill({ tone, className, children }: { tone: Tone; className?: string; children: ReactNode }) {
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

/** Lettering and the inner frame of the enamel board, per state. */
const BOARD = {
  open: "text-green-700",
  paused: "text-amber-700",
  closed: "text-red-600",
} as const satisfies Record<Tone, string>;

/**
 * Whether customers can order now, as the sign a shop hangs on its door: a board on a cord
 * from a nail, "OUVERT" / "jusqu'à 23h". It swings into place when hung or when the state
 * flips, and sways on hover. Screen readers get the full sentence instead.
 */
export function StoreSign({ status, className }: { status: StoreStatus; className?: string }) {
  const i18n = useI18n();
  const tone: Tone = status.open ? "open" : status.reason;
  const { word, detail } = signLabel(status, i18n);

  return (
    <div className={cn("group relative inline-flex flex-col items-center pt-6", className)}>
      <span className="sr-only">{statusLabel(status, i18n)}</span>

      {/* The nail: the board pivots on it. */}
      <span
        aria-hidden
        className="absolute left-1/2 top-0 z-20 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#f4f4f5,#71717a)] shadow-[0_1px_2px_rgb(0_0_0/0.6)]"
      />

      <div
        key={tone}
        aria-hidden
        className="relative origin-[50%_-1.5rem] animate-sign-swing group-hover:animate-sign-nudge motion-reduce:animate-none"
      >
        {/* The cord, from the nail to the two eyelets. */}
        <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="absolute inset-x-0 -top-6 z-10 h-8 w-full overflow-visible">
          <path
            d="M14 36 L50 0 L86 36"
            fill="none"
            stroke="#d6b77a"
            strokeWidth="1.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div
          className={cn(
            "relative min-w-28 rounded-md bg-[linear-gradient(180deg,#fffdf6,#f3ead3)] px-4 pb-1.5 pt-3 text-center rtl:pb-2",
            "shadow-[0_14px_24px_-8px_rgb(0_0_0/0.7),inset_0_-2px_0_rgb(0_0_0/0.08)]",
            BOARD[tone],
          )}
        >
          {/* Painted frame inset from the edge, like an enamel sign. */}
          <span className="pointer-events-none absolute inset-1 rounded-[0.25rem] border-[1.5px] border-current opacity-40" />
          {/* Eyelets the cord runs through. */}
          <span className="absolute left-[14%] top-2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-500 ring-1 ring-zinc-700/40" />
          <span className="absolute left-[86%] top-2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-500 ring-1 ring-zinc-700/40" />

          <span className="block text-lg font-black uppercase leading-tight rtl:leading-normal tracking-[0.18em] ltr:pl-[0.18em]">{word}</span>
          {detail && <span className="mt-0.5 block text-[0.65rem] font-semibold text-ink/60">{detail}</span>}
        </div>
      </div>
    </div>
  );
}
