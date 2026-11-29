"use client";

import { useState } from "react";
import { AlertIcon, ExternalLinkIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import { TIME_PATTERN, type WeeklyHours } from "@/lib/opening-hours";
import { isInternationalPhone, normalizePhone } from "@/lib/phone";
import type { StoreSettings } from "@/lib/restaurant";
import { settingsInput, type SettingsInput } from "@/lib/validators/settings";
import { saveSettingsAction } from "@/server/actions/admin";
import { AdminForm, FormSection, MoneyInput, TextArea, TextInput, Toggle, TranslationSections, useFormState } from "../form";
import { OpeningHoursEditor } from "./opening-hours-editor";
import { StorePreview } from "./store-preview";

type Props = { settings: StoreSettings; envWhatsappNumber: string | null };

/**
 * The restaurant's settings. "Annuler" puts every field back as saved, by remounting the
 * editor (money fields keep their own text).
 */
export function SettingsForm(props: Props) {
  const [generation, setGeneration] = useState(0);
  return <SettingsEditor key={generation} {...props} onReset={() => setGeneration((g) => g + 1)} />;
}

function SettingsEditor({ settings, envWhatsappNumber, onReset }: Props & { onReset: () => void }) {
  const router = useRouter();
  const { t } = useI18n();
  const { data, set, isDirty } = useFormState<SettingsInput>(settings);
  const preview = toPreview(data, envWhatsappNumber);

  return (
    <AdminForm
      data={data}
      dirty={isDirty}
      schema={settingsInput}
      save={saveSettingsAction}
      onSaved={() => router.refresh()}
      savedMessage={t("admin.settings.saved")}
      cancel={
        <Button variant="ghost" disabled={!isDirty} onClick={onReset}>
          {t("admin.form.cancel")}
        </Button>
      }
      aside={<StorePreview settings={preview} />}
    >
      <FormSection title={t("admin.settings.online")} description={t("admin.settings.onlineHint")}>
        <Toggle
          label={t("admin.settings.accepting")}
          hint={t("admin.settings.acceptingHint")}
          checked={data.acceptingOrders}
          onChange={(v) => set("acceptingOrders", v)}
        />
        {!data.acceptingOrders && (
          <TextArea
            label={t("admin.settings.pauseMessage")}
            name="pauseMessage"
            hint={t("admin.settings.pauseMessageHint")}
            placeholder={t("admin.settings.pauseMessagePlaceholder")}
            value={data.pauseMessage}
            onChange={(v) => set("pauseMessage", v)}
          />
        )}
        <TextInput
          label={t("admin.settings.whatsapp")}
          name="whatsappNumber"
          inputMode="tel"
          dir="ltr"
          autoComplete="tel"
          placeholder={envWhatsappNumber ?? "0612345678"}
          value={data.whatsappNumber}
          onChange={(v) => set("whatsappNumber", v)}
          hint={<WhatsappHint typed={data.whatsappNumber ?? ""} envNumber={envWhatsappNumber} />}
        />
      </FormSection>

      <FormSection title={t("admin.settings.delivery")}>
        <Toggle
          label={t("admin.settings.deliveryOffer")}
          hint={t("admin.settings.deliveryEverywhere", { city: data.city || t("admin.settings.yourCity") })}
          checked={data.deliveryEnabled}
          onChange={(v) => set("deliveryEnabled", v)}
        />
        {data.deliveryEnabled && (
          <div className="grid gap-5 sm:grid-cols-3">
            <MoneyInput
              label={t("admin.settings.deliveryFee")}
              name="deliveryFee"
              hint={t("admin.settings.deliveryFeeHint")}
              value={data.deliveryFee}
              onChange={(v) => set("deliveryFee", v)}
            />
            <MoneyInput
              label={t("admin.settings.deliveryMinimum")}
              name="deliveryMinimum"
              hint={t("admin.settings.deliveryMinimumHint")}
              value={data.deliveryMinimum}
              onChange={(v) => set("deliveryMinimum", v)}
            />
            <TextInput
              label={t("admin.settings.deliveryEta")}
              name="deliveryEta"
              placeholder="25–40 min"
              value={data.deliveryEta}
              onChange={(v) => set("deliveryEta", v)}
            />
          </div>
        )}
      </FormSection>

      <FormSection title={t("admin.settings.pickup")}>
        <Toggle
          label={t("admin.settings.pickupOffer")}
          name="pickupEnabled"
          hint={t("admin.settings.pickupHint")}
          checked={data.pickupEnabled}
          onChange={(v) => set("pickupEnabled", v)}
        />
        {data.pickupEnabled && (
          <TextInput
            label={t("admin.settings.pickupAddress")}
            name="pickupAddress"
            hint={t("admin.settings.pickupAddressHint")}
            placeholder={t("admin.settings.pickupAddressPlaceholder")}
            value={data.pickupAddress}
            onChange={(v) => set("pickupAddress", v)}
          />
        )}
      </FormSection>

      <FormSection title={t("admin.settings.hours")}>
        <Toggle
          label={t("admin.settings.hoursOn")}
          hint={t("admin.settings.hoursHint")}
          checked={data.hoursEnabled}
          onChange={(v) => set("hoursEnabled", v)}
        />
        {data.hoursEnabled && (
          <OpeningHoursEditor name="openingHours" value={data.openingHours} onChange={(v) => set("openingHours", v)} />
        )}
      </FormSection>

      <FormSection title={t("admin.settings.address")} description={t("admin.settings.addressHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label={t("admin.settings.district")} name="district" value={data.district} onChange={(v) => set("district", v)} required />
          <TextInput label={t("admin.settings.city")} name="city" value={data.city} onChange={(v) => set("city", v)} required />
        </div>
      </FormSection>

      <TranslationSections
        fields={{
          district: { label: t("admin.settings.district"), source: data.district },
          city: { label: t("admin.settings.city"), source: data.city },
          deliveryEta: { label: t("admin.settings.deliveryEta"), source: data.deliveryEta },
          pickupAddress: { label: t("admin.settings.pickupAddress"), source: data.pickupAddress },
          pauseMessage: { label: t("admin.settings.pauseMessage"), source: data.pauseMessage, multiline: true },
        }}
        value={data.translations}
        onChange={(v) => set("translations", v)}
      />
    </AdminForm>
  );
}

/** Where orders go: a link to test the typed number, or what happens while it's empty. */
function WhatsappHint({ typed, envNumber }: { typed: string; envNumber: string | null }) {
  const { t } = useI18n();
  const digits = normalizePhone(typed.trim());
  if (digits) {
    if (!isInternationalPhone(digits)) return t("admin.settings.whatsappFormat");
    return (
      <>
        {t("admin.settings.whatsappOk")}{" "}
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-foreground underline-offset-2 hover:underline"
        >
          {t("admin.settings.whatsappTest")}
          <ExternalLinkIcon className="size-3.5" />
        </a>
      </>
    );
  }
  if (envNumber) return t("admin.settings.whatsappEnv", { number: envNumber });
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
      <AlertIcon className="size-4" />
      {t("admin.settings.whatsappMissing")}
    </span>
  );
}

/**
 * The form as the storefront would read it once saved: the number with its fallback, and
 * days with an unfinished time left out rather than misread.
 */
function toPreview(data: SettingsInput, envNumber: string | null): StoreSettings {
  const digits = normalizePhone((data.whatsappNumber ?? "").trim());
  const openingHours: WeeklyHours = data.openingHours.map((d) =>
    TIME_PATTERN.test(d.opens) && TIME_PATTERN.test(d.closes) ? d : { ...d, open: false },
  );
  return {
    ...data,
    pauseMessage: data.pauseMessage?.trim() || null,
    pickupAddress: data.pickupAddress?.trim() || null,
    whatsappNumber: isInternationalPhone(digits) ? digits : digits ? null : envNumber,
    openingHours,
    translations: data.translations ?? {},
  };
}
