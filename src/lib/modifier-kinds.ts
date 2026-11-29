export const MODIFIER_KINDS = ["sauce", "extra", "option"] as const;
export type ModifierKind = (typeof MODIFIER_KINDS)[number];
