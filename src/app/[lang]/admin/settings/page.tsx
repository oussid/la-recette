import { AdminPage } from "@/components/admin/page";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { getI18n, pageTitle } from "@/i18n/server";
import { getSettingsAdmin } from "@/server/services/settings";

export const generateMetadata = pageTitle("settings");

export default async function SettingsPage() {
  const [{ settings, updatedAt, envWhatsappNumber }, { t }] = await Promise.all([getSettingsAdmin(), getI18n()]);
  return (
    <AdminPage title={t("meta.titles.settings")} description={t("admin.settings.description")}>
      {/* Keyed on the save time: after a save, the refresh remounts the form with what was stored. */}
      <SettingsForm key={updatedAt?.toISOString() ?? "defaults"} settings={settings} envWhatsappNumber={envWhatsappNumber} />
    </AdminPage>
  );
}
