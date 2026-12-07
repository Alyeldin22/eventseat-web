import { DOCUMENT } from '@angular/common';
import { type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../../config/api.config';

/**
 * Tells the API which language the user reads, so server messages can be
 * localized. Reads `<html lang>` (kept in sync by LanguageService) instead of
 * injecting the service, which would create an HttpClient <-> i18n cycle.
 */
export const acceptLanguageInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  const lang = inject(DOCUMENT).documentElement.lang;

  if (!lang || !req.url.startsWith(baseUrl) || req.headers.has('Accept-Language')) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'Accept-Language': lang } }));
};
