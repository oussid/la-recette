/** Arabic letters typed several ways (hamza seats, final yaa, taa marbuta) folded to one. */
const ARABIC_FOLDS: [RegExp, string][] = [
  [/[أإآٱ]/g, "ا"],
  [/ى/g, "ي"],
  [/ة/g, "ه"],
  [/ؤ/g, "و"],
  [/ئ/g, "ي"],
];

/**
 * Lowercase, accent-free form for forgiving search: "Crème Brûlée" → "creme brulee",
 * "الدجاجة المشويّة" → "الدجاجه المشويه" (no harakat or tatweel, unified letter variants).
 */
export function normalizeSearch(text: string): string {
  let out = text
    .normalize("NFD")
    .replace(/[\p{Diacritic}ً-ٰٟـ]/gu, "")
    .toLowerCase()
    .trim();
  for (const [pattern, replacement] of ARABIC_FOLDS) out = out.replace(pattern, replacement);
  return out;
}
