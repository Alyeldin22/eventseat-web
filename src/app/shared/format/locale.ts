/** Intl locale for each UI language; Arabic uses Egyptian conventions (Arabic-Indic digits). */
const LOCALES: Readonly<Record<string, string>> = { en: 'en-US', ar: 'ar-EG' };

export function localeFor(language: string): string {
  return LOCALES[language] ?? language;
}
