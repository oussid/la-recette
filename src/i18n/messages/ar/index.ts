import type { Messages } from "../types";
import { admin } from "./admin";
import { auth } from "./auth";
import { common, meta, nav, store } from "./common";
import { errors, pricing, validation } from "./errors";
import { cart, checkout, item, menu, orders, whatsapp } from "./shop";

export const ar: Messages = { common, nav, meta, store, menu, item, cart, checkout, orders, whatsapp, auth, admin, errors, pricing, validation };
