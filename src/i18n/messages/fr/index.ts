import { admin } from "./admin";
import { auth } from "./auth";
import { common, meta, nav, store } from "./common";
import { errors, pricing, validation } from "./errors";
import { cart, checkout, item, menu, orders, whatsapp } from "./shop";

/** The source dictionary: every other locale must provide exactly these keys (see `Messages`). */
export const fr = { common, nav, meta, store, menu, item, cart, checkout, orders, whatsapp, auth, admin, errors, pricing, validation } as const;
