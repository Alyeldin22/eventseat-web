import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { provideAuth } from './core/auth/auth.providers';
import { acceptLanguageInterceptor } from './core/http/interceptors/accept-language.interceptor';
import { apiErrorInterceptor } from './core/http/interceptors/api-error.interceptor';
import { provideI18n } from './core/i18n/i18n.providers';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    // Order matters: authInterceptor sits outside apiErrorInterceptor so it sees normalised ApiErrors.
    provideHttpClient(
      withFetch(),
      withInterceptors([acceptLanguageInterceptor, authInterceptor, apiErrorInterceptor]),
    ),
    provideI18n(),
    provideAuth(),
  ],
};
