import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import {
  type EnvironmentProviders,
  inject,
  isDevMode,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { provideTransloco } from '@jsverse/transloco';
import { LanguageService } from './language.service';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './languages';
import { TranslocoHttpLoader } from './transloco-http-loader';

/** Transloco + language bootstrap, so the first paint is already translated. */
export function provideI18n(): EnvironmentProviders {
  // English locale data ships with Angular; Arabic is needed for DatePipe & co.
  registerLocaleData(localeAr, 'ar');
  return makeEnvironmentProviders([
    provideTransloco({
      config: {
        availableLangs: SUPPORTED_LANGUAGES.map((language) => language.code),
        defaultLang: DEFAULT_LANGUAGE,
        fallbackLang: DEFAULT_LANGUAGE,
        missingHandler: { useFallbackTranslation: true },
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    provideAppInitializer(() => inject(LanguageService).init()),
  ]);
}
