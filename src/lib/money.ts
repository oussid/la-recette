const formatter = new Intl.NumberFormat("fr-MA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 4500 → "45,00 MAD" */
export function formatMAD(centimes: number): string {
  return `${formatter.format(centimes / 100)} MAD`;
}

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

/** 20 → "−20 %" (French spacing: narrow no-break space before the sign). */
export function formatDiscount(percent: number): string {
  return `−${percent} %`;
}
