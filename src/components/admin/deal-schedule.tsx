"use client";

import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/i18n/client";
import type { DealSchedule } from "@/lib/menu";

const TONES: Record<Exclude<DealSchedule, "always">, ComponentProps<typeof Badge>["variant"]> = {
  upcoming: "blue",
  live: "green",
  ended: "default",
};

/** Where a dated deal stands today; nothing for a deal without dates. */
export function DealScheduleBadge({ schedule }: { schedule: DealSchedule }) {
  const { messages } = useI18n();
  if (schedule === "always") return null;
  return <Badge variant={TONES[schedule]}>{messages.admin.deals.schedule[schedule]}</Badge>;
}
