"use client";

import { useI18n } from "@/i18n/client";
import { MODIFIER_KINDS, type ModifierKind } from "@/lib/modifier-kinds";
import { cn } from "@/lib/utils";
import { GuardedLink } from "./shell/unsaved-changes";

/** One tab per kind of option group, with its count; looks like a segmented control. */
export function ModifierKindTabs({ current, counts }: { current: ModifierKind; counts: Record<ModifierKind, number> }) {
  const { t, messages } = useI18n();
  return (
    <nav aria-label={t("admin.modifiers.kinds")} className="grid grid-cols-3 gap-1 rounded-2xl bg-card p-1 shadow-sm ring-1 ring-border sm:inline-grid sm:w-auto">
      {MODIFIER_KINDS.map((k) => {
        const active = k === current;
        return (
          <GuardedLink
            key={k}
            href={`/admin/modifiers/${k}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
              active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {messages.admin.kinds[k]}
            <span className={cn("tabular-nums", active ? "text-background/60" : "text-muted-foreground/70")}>{counts[k]}</span>
          </GuardedLink>
        );
      })}
    </nav>
  );
}
