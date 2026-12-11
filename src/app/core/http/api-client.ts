import { HttpClient, type HttpContext, type HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { type ApiSuccess, type Paged, type PaginationMeta } from './api.types';

export type QueryParams =
  HttpParams | Record<string, string | number | boolean | readonly string[]>;

export interface RequestOptions {
  params?: QueryParams;
  /** Send cookies cross-origin (needed for the httpOnly refresh-token cookie). */
  withCredentials?: boolean;
  context?: HttpContext;
}

/** Data together with the envelope's `meta` (e.g. `serverTime` for countdowns). */
export interface WithMeta<T> {
  data: T;
  meta: Record<string, unknown>;
}

/**
 * Thin typed wrapper over HttpClient that unwraps the `{ success, data }`
 * envelope so feature data-access code works with plain domain types.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  get<T>(path: string, params?: QueryParams, options: RequestOptions = {}): Observable<T> {
    return this.http
      .get<ApiSuccess<T>>(this.url(path), { ...options, ...(params ? { params } : {}) })
      .pipe(map((response) => response.data));
  }

  /** Like `get`, but keeps the envelope's `meta`. */
  getWithMeta<T>(path: string, params?: QueryParams): Observable<WithMeta<T>> {
    return this.http
      .get<ApiSuccess<T>>(this.url(path), params ? { params } : {})
      .pipe(map(withMeta));
  }

  /** Like `post`, but keeps the envelope's `meta`. */
  postWithMeta<T, B = unknown>(path: string, body: B): Observable<WithMeta<T>> {
    return this.http.post<ApiSuccess<T>>(this.url(path), body).pipe(map(withMeta));
  }

  /** List endpoints: returns the items with `meta.pagination`. */
  getPage<T>(
    path: string,
    params?: QueryParams,
    options: RequestOptions = {},
  ): Observable<Paged<T>> {
    return this.http
      .get<ApiSuccess<T[]>>(this.url(path), { ...options, ...(params ? { params } : {}) })
      .pipe(
        map((response) => {
          const pagination = response.meta?.['pagination'] as PaginationMeta | undefined;
          return {
            items: response.data,
            pagination: pagination ?? {
              page: 1,
              limit: response.data.length,
              total: response.data.length,
              totalPages: response.data.length === 0 ? 0 : 1,
            },
          };
        }),
      );
  }

  post<T, B = unknown>(path: string, body: B, options: RequestOptions = {}): Observable<T> {
    return this.http
      .post<ApiSuccess<T>>(this.url(path), body, options)
      .pipe(map((response) => response.data));
  }

  /** For endpoints that answer `204 No Content`. */
  postNoContent<B = unknown>(
    path: string,
    body: B,
    options: RequestOptions = {},
  ): Observable<void> {
    return this.http.post<unknown>(this.url(path), body, options).pipe(map(() => undefined));
  }

  patch<T, B = unknown>(path: string, body: B, options: RequestOptions = {}): Observable<T> {
    return this.http
      .patch<ApiSuccess<T>>(this.url(path), body, options)
      .pipe(map((response) => response.data));
  }

  /** For `DELETE` endpoints that answer `204 No Content`. */
  delete(path: string, options: RequestOptions = {}): Observable<void> {
    return this.http.delete<unknown>(this.url(path), options).pipe(map(() => undefined));
  }

  /** For `DELETE` endpoints that answer with the resource in its final state. */
  deleteReturning<T>(path: string, options: RequestOptions = {}): Observable<T> {
    return this.http
      .delete<ApiSuccess<T>>(this.url(path), options)
      .pipe(map((response) => response.data));
  }

  url(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
}

function withMeta<T>(response: ApiSuccess<T>): WithMeta<T> {
  return { data: response.data, meta: response.meta ?? {} };
}
