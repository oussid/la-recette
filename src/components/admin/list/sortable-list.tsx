"use client";

import { configure } from "@dnd-kit/abstract";
import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { Accessibility, defaultPreset } from "@dnd-kit/dom";
import { RestrictToElement } from "@dnd-kit/dom/modifiers";
import { move } from "@dnd-kit/helpers";
import { DragDropProvider, type DragEndEvent } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { useMemo, useRef, useState, useTransition, type ComponentProps } from "react";
import { toast } from "sonner";
import { GripIcon } from "@/components/icons";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import type { I18n } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import { EntityList, EntityRow } from "./entity-row";

type Result = { ok: true } | { ok: false; error: string };
type Orderable = { id: string; name: string };
/** What a dragged row carries, for the announcements. */
type RowData = { name: string; total: number };
type RowProps = Omit<ComponentProps<typeof EntityRow>, "ref" | "handle" | "dragging" | "title">;

/**
 * A list of rows put in order by dragging their grip (or, from the keyboard: Space, the
 * arrows, Space). Each drop moves the rows at once and saves the whole order; a failed save
 * puts them back with a toast.
 *
 * `locked` keeps the grips but disables them: while the list is filtered or searched, its
 * rows are a subset, and their order alone can't be saved.
 */
export function SortableEntityList<T extends Orderable>({
  items,
  save,
  locked = false,
  row,
}: {
  /** In their saved order. */
  items: T[];
  save: (ids: string[]) => Promise<Result>;
  locked?: boolean;
  /** What a row shows; its title is the item's name. */
  row: (item: T) => RowProps;
}) {
  const i18n = useI18n();
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const { ordered, reorder, pending } = useSortableOrder(items, save);
  const disabled = locked || items.length < 2;

  const plugins = useMemo(() => [...defaultPreset.plugins, configure(Accessibility, announcements(i18n))], [i18n]);
  const modifiers = useMemo(() => [RestrictToVerticalAxis, RestrictToElement.configure({ element: list })], [list]);

  return (
    <DragDropProvider plugins={plugins} modifiers={modifiers} onDragEnd={reorder}>
      <EntityList ref={setList} aria-busy={pending}>
        {ordered.map((item, index) => (
          <SortableRow
            key={item.id}
            item={item}
            index={index}
            total={ordered.length}
            disabled={disabled}
            locked={locked}
            {...row(item)}
          />
        ))}
      </EntityList>
    </DragDropProvider>
  );
}

/** Says why the grips are off while the list is searched or filtered. */
export function OrderLockedHint() {
  const { t } = useI18n();
  return (
    <p className="flex items-center gap-1.5 px-1 text-sm text-muted-foreground">
      <GripIcon className="size-4 opacity-60" />
      {t("admin.list.order.filtered")}
    </p>
  );
}

function SortableRow<T extends Orderable>({
  item,
  index,
  total,
  disabled,
  locked,
  ...props
}: RowProps & { item: T; index: number; total: number; disabled: boolean; locked: boolean }) {
  const { t } = useI18n();
  const data: RowData = { name: item.name, total };
  const { ref, handleRef, isDragging, isDropping } = useSortable({ id: item.id, index, disabled, data });
  return (
    <EntityRow
      {...props}
      ref={ref}
      title={item.name}
      dragging={isDragging || isDropping}
      handle={
        <button
          type="button"
          ref={handleRef}
          disabled={disabled}
          aria-label={t("admin.list.order.handle", { name: item.name })}
          title={locked ? t("admin.list.order.filtered") : undefined}
          className={cn(
            "relative z-10 -me-1 flex size-8 shrink-0 touch-none items-center justify-center rounded-lg text-muted-foreground/70 outline-none transition-colors",
            "focus-visible:ring-2 focus-visible:ring-ring",
            disabled ? "cursor-not-allowed opacity-35" : "cursor-grab hover:bg-muted hover:text-foreground active:cursor-grabbing",
          )}
        >
          <GripIcon className="size-4.5" />
        </button>
      }
    />
  );
}

/**
 * The rows in their on-screen order: the saved order, moved at once on a drop. Saves the
 * whole order; only the latest save may refresh the page or put the rows back on failure.
 */
function useSortableOrder<T extends Orderable>(items: T[], save: (ids: string[]) => Promise<Result>) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const latest = useRef(0);

  const savedIds = items.map((it) => it.id);
  const [ids, setIds] = useState(savedIds);
  // Follow the server's order whenever it changes (a refresh, a filter, a new row).
  const [syncedTo, setSyncedTo] = useState(savedIds.join());
  if (syncedTo !== savedIds.join()) {
    setSyncedTo(savedIds.join());
    setIds(savedIds);
  }

  const byId = new Map(items.map((it) => [it.id, it]));
  const ordered = ids.flatMap((id) => byId.get(id) ?? []);

  const reorder = (event: DragEndEvent) => {
    const next = move(ids, event);
    if (next === ids) return; // cancelled, or dropped where it was

    setIds(next);
    const request = ++latest.current;
    startTransition(async () => {
      const res = await save(next);
      if (request !== latest.current) return;
      if (!res.ok) {
        setIds(savedIds);
        toast.error(res.error);
        return;
      }
      toast.success(t("admin.list.order.saved"), { id: "list-order" });
      router.refresh();
    });
  };

  return { ordered, reorder, pending };
}

/** What a screen reader hears while a row moves: its name and position, in the page's language. */
function announcements(i18n: I18n) {
  const { t } = i18n;
  type Event = Pick<DragEndEvent, "operation">;
  const describe = ({ operation: { source } }: Event) => {
    if (!source) return undefined;
    const { name, total } = source.data as RowData;
    return { name, total, position: (isSortable(source) ? source.index : 0) + 1 };
  };
  const say = (key: "picked" | "moved" | "dropped") => (event: Event) => {
    const row = describe(event);
    return row && t(`admin.list.order.${key}`, row);
  };
  return {
    screenReaderInstructions: { draggable: t("admin.list.order.instructions") },
    announcements: {
      dragstart: say("picked"),
      dragover: say("moved"),
      dragend: (event: DragEndEvent) => {
        const row = describe(event);
        if (row && event.canceled) return t("admin.list.order.cancelled", { name: row.name });
        return say("dropped")(event);
      },
    },
  };
}
