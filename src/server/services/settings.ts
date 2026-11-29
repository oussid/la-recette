import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { connection } from "next/server";
import { envWhatsappNumber } from "@/env";
import { localize } from "@/i18n/content";
import { getLocale } from "@/i18n/server";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/restaurant";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { storeSettings } from "@/server/db/schema";

const SETTINGS_TAG = "settings";

/** The saved row, or the defaults while the settings page was never saved. */
async function readStored(): Promise<{ settings: StoreSettings; updatedAt: Date | null }> {
  const row = await db.query.storeSettings.findFirst();
  if (!row) return { settings: DEFAULT_SETTINGS, updatedAt: null };
  const { id: _, updatedAt, ...settings } = row;
  return { settings, updatedAt };
}

async function cachedStored() {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("max");
  return (await readStored()).settings;
}

/** The env var stands in for the WhatsApp number until one is saved; read per request, outside the cache. */
const withEnvFallback = (s: StoreSettings): StoreSettings => ({ ...s, whatsappNumber: s.whatsappNumber ?? envWhatsappNumber });

/**
 * For the storefront, in the page's language: cached until an admin saves the settings.
 * Request-time (the env fallback is read at runtime), so pages read it behind a Suspense boundary.
 */
export async function getStoreSettings() {
  await connection();
  return localize(withEnvFallback(await cachedStored()), await getLocale());
}

/** Uncached and with its translations, for placing an order against the settings as they are right now. */
export const loadStoreSettings = async () => withEnvFallback((await readStored()).settings);

/** The settings as saved (no env fallback mixed in), and the env number they fall back to. */
export async function getSettingsAdmin() {
  await requireAdmin();
  return { ...(await readStored()), envWhatsappNumber };
}

export async function saveSettings(input: StoreSettings) {
  await db
    .insert(storeSettings)
    .values({ id: 1, ...input })
    .onConflictDoUpdate({ target: storeSettings.id, set: { ...input, updatedAt: new Date() } });
  updateTag(SETTINGS_TAG);
}
