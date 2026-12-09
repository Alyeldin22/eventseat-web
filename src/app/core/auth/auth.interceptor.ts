import { type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiError } from '../http/api-error';
import { AUTH_RETRIED, SKIP_AUTH } from './auth.context';
import { AuthStore } from './auth.store';

/** Codes that mean "your access token is no good, a refresh may fix it". */
const REFRESHABLE = new Set(['TOKEN_EXPIRED', 'INVALID_TOKEN']);

function withToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/**
 * Attaches the in-memory access token to API calls. When the API answers
 * TOKEN_EXPIRED / INVALID_TOKEN it refreshes once (shared across concurrent
 * requests by AuthStore) and replays the request; if the refresh fails the
 * user is sent to the login page with a return URL.
 *
 * Must be registered *before* `apiErrorInterceptor`, so errors reach it
 * already normalised into `ApiError`.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  if (req.context.get(SKIP_AUTH) || !req.url.startsWith(baseUrl)) {
    return next(req);
  }

  const store = inject(AuthStore);
  const router = inject(Router);
  const token = store.accessToken();
  const outgoing = token ? withToken(req, token) : req;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      const canRetry =
        token !== null &&
        !req.context.get(AUTH_RETRIED) &&
        error instanceof ApiError &&
        REFRESHABLE.has(error.code);
      if (!canRetry) {
        return throwError(() => error);
      }

      return store.refresh().pipe(
        catchError((refreshError: unknown) => {
          void router.navigate(['/auth/login'], {
            queryParams: { returnUrl: router.url, reason: 'expired' },
          });
          return throwError(() => refreshError);
        }),
        switchMap((freshToken) => {
          const retried = withToken(req, freshToken);
          retried.context.set(AUTH_RETRIED, true);
          return next(retried);
        }),
      );
    }),
  );
};
