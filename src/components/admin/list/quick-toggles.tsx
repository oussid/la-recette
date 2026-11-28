"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import type { VisibilityEntity } from "@/lib/validators/menu";
import { setProductAvailabilityAction, setVisibilityAction } from "@/server/actions/admin";

type Result = { ok: true } | { ok: false; error: string };

/**
 * A switch that saves as soon as it flips: it moves at once, reverts with a toast if the
 * save fails, and refreshes the page once it worked.
 */
function InstantSwitch({
  checked,
  label,
  visibleLabel,
  save,
  success,
}: {
  checked: boolean;
  /** Accessible name, naming the record: "En stock : Cheese burger". */
  label: string;
  /** Short text next to the switch, from `sm` up. */
  visibleLabel: string;
  save: (next: boolean) => Promise<Result>;
  success: (next: boolean) => string;
}) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();

  const toggle = (next: boolean) =>
    startTransition(async () => {
      setOptimistic(next);
      const res = await save(next);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(success(next));
      router.refresh();
    });

  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-full py-2 pl-2 text-sm font-medium text-muted-foreground">
      <span className="hidden sm:inline">{visibleLabel}</span>
      <Switch checked={optimistic} onCheckedChange={toggle} aria-label={label} aria-busy={pending} />
    </label>
  );
}

/** "En stock" switch: a sold-out product stays on the menu but can't be ordered. */
export function AvailabilitySwitch({ id, name, isAvailable }: { id: string; name: string; isAvailable: boolean }) {
  return (
    <InstantSwitch
      checked={isAvailable}
      label={`En stock : ${name}`}
      visibleLabel="En stock"
      save={(next) => setProductAvailabilityAction({ id, isAvailable: next })}
      success={(next) => (next ? `${name} est de nouveau en stock` : `${name} est marqué épuisé`)}
    />
  );
}

/** "Visible" switch: shows the record on the menu or hides it. */
export function VisibilitySwitch({ entity, id, name, isActive }: { entity: VisibilityEntity; id: string; name: string; isActive: boolean }) {
  return (
    <InstantSwitch
      checked={isActive}
      label={`Visible sur la carte : ${name}`}
      visibleLabel="Visible"
      save={(next) => setVisibilityAction({ entity, id, isActive: next })}
      success={(next) => (next ? `${name} est visible sur la carte` : `${name} est masqué de la carte`)}
    />
  );
}
