"use client";

import type { ReactNode } from "react";

/**
 * Native popover (light-dismiss and Escape built in), pinned under the header's right edge.
 * Closes itself when one of its links or buttons is used, since the header outlives navigation.
 */
export function PopoverPanel({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div
      id={id}
      popover="auto"
      aria-label={label}
      className="fixed inset-auto top-[calc(var(--header-h)-0.25rem)] right-[max(1rem,calc((100vw-var(--container-2xl))/2+1rem))] m-0 w-60 rounded-2xl bg-white p-1.5 text-ink shadow-xl ring-1 ring-line"
      onClick={(e) => {
        if ((e.target as Element).closest("a, button")) e.currentTarget.hidePopover();
      }}
    >
      {children}
    </div>
  );
}
