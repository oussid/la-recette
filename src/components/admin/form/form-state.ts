"use client";

import { useRef, useState } from "react";

/**
 * Object state with a typed per-field setter, and `isDirty` once it differs from where it
 * started. Compared as JSON, so an untouched `image: undefined` doesn't count.
 */
export function useFormState<T extends object>(initial: T) {
  const [baseline] = useState(() => JSON.stringify(initial));
  const [data, setData] = useState(initial);
  const set = <K extends keyof T>(key: K, value: T[K]) => setData((s) => ({ ...s, [key]: value }));
  return { data, set, setData, isDirty: JSON.stringify(data) !== baseline };
}

/**
 * Edits an array field (options, sections, slots) in place. Every change goes through
 * here so that `keys` stay attached to their rows when rows move (new rows have no id
 * yet), and `sortOrder` follows the order on screen.
 */
export function useListField<T extends { id?: string; sortOrder?: number }>(items: T[], onChange: (items: T[]) => void) {
  const nextKey = useRef(0);
  const [keys, setKeys] = useState(() => items.map((it, i) => it.id ?? `initial-${i}`));
  const reindex = (list: T[]) => list.map((it, i) => ({ ...it, sortOrder: i }));

  return {
    keys,
    update(i: number, patch: Partial<T>) {
      onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
    },
    remove(i: number) {
      onChange(reindex(items.filter((_, j) => j !== i)));
      setKeys((k) => k.filter((_, j) => j !== i));
    },
    add(item: T) {
      onChange(reindex([...items, item]));
      setKeys((k) => [...k, `added-${nextKey.current++}`]);
    },
    /** Swaps row `i` with its neighbour above (-1) or below (+1). */
    move(i: number, delta: -1 | 1) {
      const j = i + delta;
      if (j < 0 || j >= items.length) return;
      const swap = <V,>(list: V[]) => list.map((v, n) => (n === i ? list[j] : n === j ? list[i] : v));
      onChange(reindex(swap(items)));
      setKeys(swap);
    },
  };
}
