import { HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { type Observable } from 'rxjs';
import { ApiClient } from '../http/api-client';
import { SKIP_AUTH } from './auth.context';
import {
  type AuthResponse,
  type LoginRequest,
  type RegisterRequest,
  type User,
} from './auth.models';

/**
 * Typed client for `/auth`. Cookie-bearing calls use `withCredentials` so the
 * browser sends and stores the httpOnly refresh-token cookie.
 */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  private readonly cookieOptions = {
    withCredentials: true,
    context: new HttpContext().set(SKIP_AUTH, true),
  };

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/login', body, this.cookieOptions);
  }

  register(body: RegisterRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/register', body, this.cookieOptions);
  }

  refresh(): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/refresh', {}, this.cookieOptions);
  }

  logout(): Observable<void> {
    return this.api.postNoContent('/auth/logout', {}, this.cookieOptions);
  }

  me(): Observable<User> {
    return this.api.get<User>('/auth/me');
  }
}
