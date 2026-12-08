import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../http/api-client';
import { skipAuth } from './auth-http-context';
import {
  type AuthSessionResponse,
  type LoginRequest,
  type RegisterRequest,
  type SignOutResponse,
  type User,
} from './auth.models';

/** The API rejects cookie-authenticated calls without it (CSRF defence). */
export const CSRF_HEADERS = { 'X-Requested-With': 'XMLHttpRequest' } as const;

/** Typed client for /auth. Every call sends credentials so the refresh cookie flows. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  register(body: RegisterRequest): Observable<AuthSessionResponse> {
    return this.api.post<AuthSessionResponse>('/auth/register', body, {
      withCredentials: true,
      context: skipAuth(),
    });
  }

  login(body: LoginRequest): Observable<AuthSessionResponse> {
    return this.api.post<AuthSessionResponse>('/auth/login', body, {
      withCredentials: true,
      context: skipAuth(),
    });
  }

  refresh(): Observable<AuthSessionResponse> {
    return this.api.post<AuthSessionResponse>(
      '/auth/refresh',
      {},
      { withCredentials: true, headers: { ...CSRF_HEADERS }, context: skipAuth() },
    );
  }

  logout(): Observable<SignOutResponse> {
    return this.api.post<SignOutResponse>(
      '/auth/logout',
      {},
      { withCredentials: true, headers: { ...CSRF_HEADERS }, context: skipAuth() },
    );
  }

  /** Authenticated with the access token (added by the interceptor). */
  logoutEverywhere(): Observable<SignOutResponse> {
    return this.api.post<SignOutResponse>('/auth/logout-all', {}, { withCredentials: true });
  }

  me(): Observable<{ user: User }> {
    return this.api.get<{ user: User }>('/auth/me');
  }
}
