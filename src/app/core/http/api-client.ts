import { HttpClient, type HttpContext, type HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { type ApiSuccess } from './api.types';

type QueryParams = HttpParams | Record<string, string | number | boolean | readonly string[]>;

/** Per-request options; only what feature code legitimately needs. */
export interface ApiRequestOptions {
  headers?: Record<string, string>;
  /** Send and accept cookies cross-origin (the refresh-token cookie). */
  withCredentials?: boolean;
  /** Flags read by interceptors, e.g. to skip attaching the access token. */
  context?: HttpContext;
}

/**
 * Thin typed wrapper over HttpClient that unwraps the `{ success, data }`
 * envelope so feature data-access code works with plain domain types.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  get<T>(path: string, params?: QueryParams, options: ApiRequestOptions = {}): Observable<T> {
    return this.http
      .get<ApiSuccess<T>>(this.url(path), { ...options, ...(params ? { params } : {}) })
      .pipe(map((response) => response.data));
  }

  post<T, B = unknown>(path: string, body: B, options: ApiRequestOptions = {}): Observable<T> {
    return this.http
      .post<ApiSuccess<T>>(this.url(path), body, options)
      .pipe(map((response) => response.data));
  }

  patch<T, B = unknown>(path: string, body: B, options: ApiRequestOptions = {}): Observable<T> {
    return this.http
      .patch<ApiSuccess<T>>(this.url(path), body, options)
      .pipe(map((response) => response.data));
  }

  url(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
}
