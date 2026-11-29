import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/page";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { getSettingsAdmin } from "@/server/services/settings";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const { settings, updatedAt, envWhatsappNumber } = await getSettingsAdmin();
  return (
    <AdminPage title="Réglages" description="Quand et comment vos clients peuvent commander.">
      {/* Keyed on the save time: after a save, the refresh remounts the form with what was stored. */}
      <SettingsForm key={updatedAt?.toISOString() ?? "defaults"} settings={settings} envWhatsappNumber={envWhatsappNumber} />
    </AdminPage>
  );
}
