"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { cartLineInput, type CartLineInput } from "@/lib/validators/cart";

/** Display-only info is stored alongside ids; prices always come from the server quote. */
const storedLine = z.intersection(cartLineInput, z.object({ key: z.string(), name: z.string(), summary: z.array(z.string()) }));
export type StoredLine = z.output<typeof storedLine>;

const STORAGE_KEY = "la-recette:cart:v1";
const EMPTY: StoredLine[] = [];
let lines: StoredLine[] | null = null;
const listeners = new Set<() => void>();

function read(): StoredLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    const parsed = z.array(storedLine).safeParse(raw);
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function commit(next: StoredLine[]) {
  lines = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

const current = () => (lines ??= read());

export const cart = {
  add(line: CartLineInput & { name: string; summary: string[] }) {
    commit([...current(), { ...line, key: crypto.randomUUID() } as StoredLine]);
  },
  setQuantity(key: string, quantity: number) {
    commit(current().flatMap((l) => (l.key !== key ? [l] : quantity < 1 ? [] : [{ ...l, quantity: Math.min(quantity, 20) }])));
  },
  clear: () => commit([]),
};

/** Strips display fields → exact payload the server validates. */
export function toPayload(items: StoredLine[]): CartLineInput[] {
  return items.map(({ key: _k, name: _n, summary: _s, ...rest }) => rest as CartLineInput);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      lines = read();
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): StoredLine[] {
  return useSyncExternalStore(subscribe, current, () => EMPTY);
}
