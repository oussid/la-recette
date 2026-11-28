"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { cartLineInput, MAX_LINE_QUANTITY, type CartLineInput } from "@/lib/validators/cart";

/** A small localStorage-backed store, synced across tabs. */
function createStore<T>(key: string, schema: z.ZodType<T>, empty: T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();

  function read(): T {
    try {
      const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
      return parsed.success ? parsed.data : empty;
    } catch {
      return empty;
    }
  }
  const get = () => (value ??= read());

  function set(next: T) {
    value = next;
    localStorage.setItem(key, JSON.stringify(next));
    listeners.forEach((l) => l());
  }

  function subscribe(cb: () => void) {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        value = read();
        cb();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  const use = () => useSyncExternalStore(subscribe, get, () => empty);
  return { get, set, use };
}

/** Display-only info is stored alongside ids; prices always come from the server quote. */
const lineDisplay = z.object({
  name: z.string(),
  summary: z.array(z.string()),
  imagePublicId: z.string().nullable().default(null), // absent from carts saved before photos were kept
});
export type LineDisplay = z.input<typeof lineDisplay>;

const storedLine = z.intersection(cartLineInput, lineDisplay.extend({ key: z.string() }));
export type StoredLine = z.output<typeof storedLine>;

const EMPTY: StoredLine[] = [];
const lines = createStore("la-recette:cart:v1", z.array(storedLine), EMPTY);

/**
 * The order last sent to WhatsApp from this browser. Kept so that editing and
 * re-sending replaces it, and so the customer can reopen the chat.
 */
const sentOrderSchema = z
  .object({ id: z.string(), token: z.string(), number: z.number(), url: z.string(), cartKey: z.string() })
  .nullable();
export type SentOrder = NonNullable<z.output<typeof sentOrderSchema>>;
const sent = createStore("la-recette:sent-order:v1", sentOrderSchema, null);

export const cart = {
  add(line: CartLineInput & LineDisplay) {
    lines.set([...lines.get(), { imagePublicId: null, ...line, key: crypto.randomUUID() } as StoredLine]);
  },
  setQuantity(key: string, quantity: number) {
    lines.set(lines.get().flatMap((l) => (l.key !== key ? [l] : quantity < 1 ? [] : [{ ...l, quantity: Math.min(quantity, MAX_LINE_QUANTITY) }])));
  },
  /** Starts over: empties the cart and forgets the sent order. */
  clear() {
    lines.set([]);
    sent.set(null);
  },
  setSentOrder: (order: SentOrder) => sent.set(order),
  forgetSentOrder: () => sent.set(null),
};

/** Strips display fields → exact payload the server validates. */
export function toPayload(items: StoredLine[]): CartLineInput[] {
  return items.map(({ key: _k, name: _n, summary: _s, imagePublicId: _i, ...rest }) => rest as CartLineInput);
}

/** Identifies the cart contents, to tell whether a sent order still matches the cart. */
export const cartKey = (items: StoredLine[]) => JSON.stringify(toPayload(items));

/** Total units in the cart (quantities summed). */
export const cartCount = (items: StoredLine[]) => items.reduce((n, l) => n + l.quantity, 0);

export const useCart = lines.use;
export const useSentOrder = sent.use;
