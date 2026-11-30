import { snapshotTranslations, type Translations } from "@/i18n/content";

/** What a group says to customers: its name, and the titles it gives its included and paid sections. */
export type GroupTitles = {
  name: string;
  includedTitle: string | null;
  paidTitle: string | null;
  translations?: Translations<"name" | "includedTitle" | "paidTitle"> | null;
};

/** A product's section, as far as its title goes: `label` is the product's own title, null to inherit the group's. */
export type SectionTitleSource = {
  label: string | null;
  included: boolean;
  translations?: Translations<"label"> | null;
};

export type SectionTitle = { label: string; translations: Translations<"label"> };

/** The group field a section of this type takes its title from. */
export const groupTitleField = (included: boolean) => (included ? "includedTitle" : "paidTitle");

/**
 * The title a customer reads over a section: the product's own if it has one, else the group's
 * title for the section's type (included or paid), else the group's name. Each comes with its own
 * translations, so a language without one falls back to that same French text.
 */
export function sectionTitle(section: SectionTitleSource, group: GroupTitles): SectionTitle {
  if (section.label) return { label: section.label, translations: section.translations ?? {} };
  const field = groupTitleField(section.included);
  const title = group[field];
  const source = title ? { label: title, field } : { label: group.name, field: "name" };
  return { label: source.label, translations: snapshotTranslations({ label: { from: group, field: source.field } }) ?? {} };
}
