/**
 * Phone numbers as WhatsApp wants them: international digits, no "+" or "00".
 * Moroccan local numbers (0612345678, 0522…) get the 212 prefix.
 */
export function normalizePhone(raw: string): string {
  return raw
    .replace(/[\s+().-]/g, "")
    .replace(/^00/, "")
    .replace(/^0(?=[5-7]\d{8}$)/, "212");
}

/** E.164 digits: 8 to 15 digits, no leading zero. */
export const isPhone = (digits: string) => /^[1-9]\d{7,14}$/.test(digits);

/** For display: "+212 6 12 34 56 78" for Moroccan numbers, "+<digits>" otherwise. */
export function formatPhone(digits: string): string {
  const ma = /^212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(digits);
  return ma ? `+212 ${ma.slice(1).join(" ")}` : `+${digits}`;
}
