export const MODIFIER_KINDS = ["sauce", "extra", "option"] as const;
export type ModifierKind = (typeof MODIFIER_KINDS)[number];

export const MODIFIER_KIND_LABELS: Record<ModifierKind, string> = {
  sauce: "Sauces",
  extra: "Suppléments",
  option: "Options",
};
