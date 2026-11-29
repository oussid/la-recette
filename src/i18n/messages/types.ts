import type { fr } from "./fr";

/**
 * A count-dependent message, one text per CLDR plural category (`{count}` is the number).
 * French needs `one`/`other`; Arabic needs all six (checked by the dictionary tests).
 */
export type Plural = { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string };

/** The source dictionary's shape with its literal texts widened to `string`: what every locale must provide. */
type Widen<T> = T extends string
  ? string
  : T extends Plural
    ? Plural
    : T extends readonly string[]
      ? { readonly [K in keyof T]: string }
      : { readonly [K in keyof T]: Widen<T[K]> };

/** French is the source of truth: another locale missing (or adding) a key fails to compile. */
export type Messages = Widen<typeof fr>;

type Leaf = string | Plural;

/** Every translatable key, as a dot path: "cart.title", "orders.status.PENDING". */
type Paths<T, P extends string = ""> = {
  [K in Extract<keyof T, string>]: T[K] extends Leaf ? `${P}${K}` : T[K] extends readonly unknown[] ? never : Paths<T[K], `${P}${K}.`>;
}[Extract<keyof T, string>];
export type MessageKey = Paths<typeof fr>;

type At<T, K extends string> = K extends `${infer H}.${infer R}` ? At<T[H & keyof T], R> : T[K & keyof T];
type Placeholders<S> = S extends `${string}{${infer P}}${infer R}` ? P | Placeholders<R> : never;
type ParamsOf<K extends MessageKey> =
  At<typeof fr, K> extends infer V ? (V extends string ? Placeholders<V> : V extends Plural ? "count" | Placeholders<V[keyof V]> : never) : never;

/** The values a key's placeholders need, read off the French text: `t("cart.count", { count: 2 })`. */
export type MessageValues<K extends MessageKey> = [ParamsOf<K>] extends [never]
  ? [values?: undefined]
  : [values: Record<ParamsOf<K>, string | number>];
