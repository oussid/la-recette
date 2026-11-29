import { MESSAGES } from "@/i18n/messages";
import { createI18n } from "@/i18n/translator";

/** The translators the pure helpers take, for tests. */
export const fr = createI18n("fr", MESSAGES.fr);
export const ar = createI18n("ar", MESSAGES.ar);
