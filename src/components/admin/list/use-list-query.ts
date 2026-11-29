"use client";

import { useState } from "react";
import type { I18n } from "@/i18n/translator";
import { normalizeSearch } from "@/lib/text";

/** Search box state for a list: accent- and case-insensitive matching on any of a row's fields. */
export function useListQuery() {
  const [query, setQuery] = useState("");
  const needle = normalizeSearch(query);
  const matches = (...fields: (string | null | undefined)[]) =>
    !needle || fields.some((f) => f && normalizeSearch(f).includes(needle));
  return { query, setQuery, searching: needle !== "", matches };
}

export type VisibilityFilter = "all" | "visible" | "hidden";

export const matchesVisibility = (filter: VisibilityFilter, isActive: boolean) =>
  filter === "all" || (filter === "visible") === isActive;

/** The Tous / Visibles / Masqués chips, with their counts; `feminine` for catégories and offres (French agrees them). */
export function visibilityChips(rows: { isActive: boolean }[], { t }: I18n, feminine = false) {
  const hidden = rows.filter((r) => !r.isActive).length;
  return [
    { value: "all" as const, label: t(feminine ? "admin.list.allFeminine" : "admin.list.all"), count: rows.length },
    { value: "visible" as const, label: t("admin.list.visible"), count: rows.length - hidden },
    { value: "hidden" as const, label: t(feminine ? "admin.list.hiddenFeminine" : "admin.list.hidden"), count: hidden },
  ];
}
