import { Pipe, type PipeTransform } from '@angular/core';

/** BCP 47 locale used for each UI language (Egyptian Arabic shows Arabic-Indic digits). */
const LOCALES: Readonly<Record<string, string>> = { en: 'en-GB', ar: 'ar-EG' };

/**
 * Formats dates with the browser's Intl API in the active UI language, so no
 * Angular locale data has to be bundled. Pass the language as an argument to
 * keep the pipe pure: `{{ date | localizedDate: lang() }}`.
 */
@Pipe({ name: 'localizedDate' })
export class LocalizedDatePipe implements PipeTransform {
  transform(
    value: string | Date | null | undefined,
    language: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'long' },
  ): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat(LOCALES[language] ?? language, options).format(date);
  }
}
