import { type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiError } from '../http/api-error';
import { SKIP_AUTH } from './auth-http-context';
import { AuthStore } from './auth.store';

const RETRYABLE_CODES = new Set(['TOKEN_EXPIRED', 'TOKEN_INVALID']);

function withBearer<T>(req: HttpRequest<T>, token: string): HttpRequest<T> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function isExpiredAccessToken(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && RETRYABLE_CODES.has(error.code);
}

/**
 * Attaches the in-memory access token to API calls. When the API answers
 * 401 TOKEN_EXPIRED, it refreshes the session once (shared by all requests
 * failing at the same moment) and replays the original request. If the
 * refresh fails too, the user is sent to the login page with a return URL.
 *
 * Must run outside apiErrorInterceptor so it sees normalized ApiErrors.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_AUTH) || !req.url.startsWith(inject(API_BASE_URL))) {
    return next(req);
  }

  const store = inject(AuthStore);
  const router = inject(Router);
  const token = store.accessToken();

  return next(token ? withBearer(req, token) : req).pipe(
    catchError((error: unknown) => {
      if (!token || !isExpiredAccessToken(error)) {
        return throwError(() => error);
      }
      return store.refreshSession().pipe(
        catchError((refreshError: unknown) => {
          void router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
          return throwError(() => refreshError);
        }),
        switchMap((freshToken) => next(withBearer(req, freshToken))),
      );
    }),
  );
};
