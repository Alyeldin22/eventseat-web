import { TranslocoTestingModule, type TranslocoTestingOptions } from '@jsverse/transloco';
import ar from '../../public/i18n/ar.json';
import en from '../../public/i18n/en.json';

/** Real translation files, preloaded synchronously for component tests. */
export function getTranslocoTestingModule(options: TranslocoTestingOptions = {}) {
  return TranslocoTestingModule.forRoot({
    langs: { en, ar },
    translocoConfig: {
      availableLangs: ['en', 'ar'],
      defaultLang: 'en',
      reRenderOnLangChange: true,
    },
    preloadLangs: true,
    ...options,
  });
}

export const translations = { en, ar };
