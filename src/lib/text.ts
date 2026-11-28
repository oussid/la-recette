/** Joins class names, skipping falsy entries: cx("a", cond && "b"). */
export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

/** Lowercase, accent-free form for forgiving search: "Crème Brûlée" → "creme brulee". */
export const normalizeSearch = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** French count label: 0 and 1 are singular. plural(2, "article") → "2 articles". */
export const plural = (n: number, singular: string, pluralForm = `${singular}s`) =>
  `${n} ${n > 1 ? pluralForm : singular}`;
