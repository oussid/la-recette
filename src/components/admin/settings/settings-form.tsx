"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, ExternalLinkIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { TIME_PATTERN, type WeeklyHours } from "@/lib/opening-hours";
import { isInternationalPhone, normalizePhone } from "@/lib/phone";
import type { StoreSettings } from "@/lib/restaurant";
import { settingsInput, type SettingsInput } from "@/lib/validators/settings";
import { saveSettingsAction } from "@/server/actions/admin";
import { AdminForm, FormSection, MoneyInput, TextArea, TextInput, Toggle, useFormState } from "../form";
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
  const { data, set, isDirty } = useFormState<SettingsInput>(settings);
  const preview = toPreview(data, envWhatsappNumber);

  return (
    <AdminForm
      data={data}
      dirty={isDirty}
      schema={settingsInput}
      save={saveSettingsAction}
      onSaved={() => router.refresh()}
      savedMessage="Réglages enregistrés"
      cancel={
        <Button variant="ghost" disabled={!isDirty} onClick={onReset}>
          Annuler
        </Button>
      }
      aside={<StorePreview settings={preview} />}
    >
      <FormSection title="Commandes en ligne" description="Le bouton d'arrêt : la carte reste consultable, seule la commande se ferme.">
        <Toggle
          label="Accepter les commandes"
          hint="Coupez en cas d'affluence, de rupture ou d'imprévu, puis rallumez quand vous êtes prêts."
          checked={data.acceptingOrders}
          onChange={(v) => set("acceptingOrders", v)}
        />
        {!data.acceptingOrders && (
          <TextArea
            label="Message aux clients"
            name="pauseMessage"
            hint="Facultatif. Affiché sur la carte et au moment de commander."
            placeholder="Nous sommes complets pour ce soir, à demain !"
            value={data.pauseMessage}
            onChange={(v) => set("pauseMessage", v)}
          />
        )}
        <TextInput
          label="Numéro WhatsApp"
          name="whatsappNumber"
          inputMode="tel"
          autoComplete="tel"
          placeholder={envWhatsappNumber ?? "0612345678"}
          value={data.whatsappNumber}
          onChange={(v) => set("whatsappNumber", v)}
          hint={<WhatsappHint typed={data.whatsappNumber ?? ""} envNumber={envWhatsappNumber} />}
        />
      </FormSection>

      <FormSection title="Livraison">
        <Toggle
          label="Proposer la livraison"
          hint={`Partout à ${data.city || "votre ville"}.`}
          checked={data.deliveryEnabled}
          onChange={(v) => set("deliveryEnabled", v)}
        />
        {data.deliveryEnabled && (
          <div className="grid gap-5 sm:grid-cols-3">
            <MoneyInput label="Frais de livraison" name="deliveryFee" hint="0 : livraison gratuite." value={data.deliveryFee} onChange={(v) => set("deliveryFee", v)} />
            <MoneyInput
              label="Minimum de commande"
              name="deliveryMinimum"
              hint="0 : pas de minimum."
              value={data.deliveryMinimum}
              onChange={(v) => set("deliveryMinimum", v)}
            />
            <TextInput label="Délai annoncé" name="deliveryEta" placeholder="25–40 min" value={data.deliveryEta} onChange={(v) => set("deliveryEta", v)} />
          </div>
        )}
      </FormSection>

      <FormSection title="Retrait au restaurant">
        <Toggle
          label="Proposer le retrait"
          name="pickupEnabled"
          hint="Le client vient chercher sa commande et paie sur place."
          checked={data.pickupEnabled}
          onChange={(v) => set("pickupEnabled", v)}
        />
        {data.pickupEnabled && (
          <TextInput
            label="Adresse du restaurant"
            name="pickupAddress"
            hint="Facultatif. Indiquée au client qui choisit le retrait."
            placeholder="12 rue Mohammed V, Mimouza"
            value={data.pickupAddress}
            onChange={(v) => set("pickupAddress", v)}
          />
        )}
      </FormSection>

      <FormSection title="Horaires d'ouverture">
        <Toggle
          label="Appliquer des horaires"
          hint="Hors horaires, la carte reste visible et la commande se ferme toute seule. Sans horaires, elle reste ouverte en continu."
          checked={data.hoursEnabled}
          onChange={(v) => set("hoursEnabled", v)}
        />
        {data.hoursEnabled && (
          <OpeningHoursEditor name="openingHours" value={data.openingHours} onChange={(v) => set("openingHours", v)} />
        )}
      </FormSection>

      <FormSection title="Adresse" description="Affichée en haut de la carte.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Quartier" name="district" value={data.district} onChange={(v) => set("district", v)} required />
          <TextInput label="Ville" name="city" value={data.city} onChange={(v) => set("city", v)} required />
        </div>
      </FormSection>
    </AdminForm>
  );
}

/** Where orders go: a link to test the typed number, or what happens while it's empty. */
function WhatsappHint({ typed, envNumber }: { typed: string; envNumber: string | null }) {
  const digits = normalizePhone(typed.trim());
  if (digits) {
    if (!isInternationalPhone(digits)) return "Format : 0612345678 ou 212612345678.";
    return (
      <>
        Les commandes arrivent sur ce numéro.{" "}
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-foreground underline-offset-2 hover:underline"
        >
          Tester
          <ExternalLinkIcon className="size-3.5" />
        </a>
      </>
    );
  }
  if (envNumber) return `Vide : le numéro de la configuration du serveur est utilisé (+${envNumber}).`;
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
      <AlertIcon className="size-4" />
      Sans numéro, personne ne peut commander.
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
  };
}
