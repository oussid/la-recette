/**
 * Money is integer centimes everywhere. Formatting for people is in `I18n.money`
 * ("45,00 MAD" / "45,00 درهم"); these helpers are for the admin's amount inputs.
 */

/** Admin input "45.5" / "45,50" → 4550. Returns NaN for invalid input. */
export function parseMAD(input: string): number {
  const normalized = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  return Math.round(Number(normalized) * 100);
}

/** 4550 → "45.50" for prefilling form inputs. */
export function centimesToInput(centimes: number): string {
  return (centimes / 100).toFixed(2);
}
