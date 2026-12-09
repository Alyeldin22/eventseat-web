/** Intl locale for each UI language; Arabic uses Egyptian conventions (Arabic-Indic digits). */
const LOCALES: Record<string, string> = { en: 'en-US', ar: 'ar-EG' };

/**
 * Formats an integer amount in minor units (piastres, cents). Whole amounts
 * drop the decimals ("EGP 500"), others keep two ("EGP 499.50").
 */
export function formatMoney(amountMinor: number, currency: string, language: string): string {
  const whole = amountMinor % 100 === 0;
  return new Intl.NumberFormat(LOCALES[language] ?? language, {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

/** Major units typed into a form → integer minor units for the API (avoids 0.1 + 0.2 issues). */
export function toMinorUnits(amountMajor: number): number {
  return Math.round(amountMajor * 100);
}

export function toMajorUnits(amountMinor: number): number {
  return amountMinor / 100;
}
