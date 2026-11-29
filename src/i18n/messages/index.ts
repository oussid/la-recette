import type { Locale } from "../config";
import { ar } from "./ar";
import { fr } from "./fr";
import type { Messages } from "./types";

export type { MessageKey, Messages, Plural } from "./types";

/** Every dictionary, for the server. The browser only ever receives the page's own, from the root layout. */
export const MESSAGES: Record<Locale, Messages> = { fr, ar };
