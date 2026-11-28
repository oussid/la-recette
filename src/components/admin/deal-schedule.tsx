import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/dates";
import type { DealSchedule } from "@/lib/menu";

const BADGES: Record<Exclude<DealSchedule, "always">, [label: string, tone: ComponentProps<typeof Badge>["variant"]]> = {
  upcoming: ["Programmée", "blue"],
  live: ["En cours", "green"],
  ended: ["Terminée", "default"],
};

/** Where a dated deal stands today; nothing for a deal without dates. */
export function DealScheduleBadge({ schedule }: { schedule: DealSchedule }) {
  if (schedule === "always") return null;
  const [label, tone] = BADGES[schedule];
  return <Badge variant={tone}>{label}</Badge>;
}

/** "Du 1 déc. au 31 déc.", "À partir du 1 déc.", "Jusqu'au 31 déc.", or null without dates. */
export function scheduleRange(startsAt: Date | null, endsAt: Date | null): string | null {
  if (startsAt && endsAt) return `Du ${formatShortDate(startsAt)} au ${formatShortDate(endsAt)}`;
  if (startsAt) return `À partir du ${formatShortDate(startsAt)}`;
  if (endsAt) return `Jusqu'au ${formatShortDate(endsAt)}`;
  return null;
}
