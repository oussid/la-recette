/**
 * A WhatsApp number as typed (0612345678, +212 6 12 34 56 78, 00212…) → international
 * digits for wa.me links (212612345678). Moroccan local numbers get the 212 prefix.
 */
export function normalizePhone(input: string): string {
  return input
    .replace(/[\s+().-]/g, "")
    .replace(/^00/, "")
    .replace(/^0(?=[5-7]\d{8}$)/, "212");
}

/** International digits, without the leading +: what wa.me accepts. */
export const isInternationalPhone = (digits: string) => /^[1-9]\d{7,14}$/.test(digits);

export const PHONE_HINT = "Utilisez 0612345678 ou le format international, ex. 212612345678";
