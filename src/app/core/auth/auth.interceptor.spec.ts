import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiError } from '../http/api-error';
import { apiErrorInterceptor } from '../http/interceptors/api-error.interceptor';
import { skipAuth } from './auth-http-context';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from './auth.store';

const BASE = 'http://api.test/api/v1';
const expired = {
  success: false,
  error: { code: 'TOKEN_EXPIRED', message: 'Access token has expired' },
};

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let token: WritableSignal<string | null>;
  let refreshes: Subject<string>[];
  let refreshSession: jasmine.Spy;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    token = signal<string | null>('old-token');
    refreshes = [];
    refreshSession = jasmine.createSpy('refreshSession').and.callFake(() => {
      const subject = new Subject<string>();
      refreshes.push(subject);
      return subject;
    });
    router = jasmine.createSpyObj<Router>('Router', ['navigate'], { url: '/account' });
    router.navigate.and.resolveTo(true);

    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        { provide: AuthStore, useValue: { accessToken: token, refreshSession } },
        { provide: Router, useValue: router },
        provideHttpClient(withInterceptors([authInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('adds the Bearer token to API requests', () => {
    http.get(`${BASE}/auth/me`).subscribe();

    const req = backend.expectOne(`${BASE}/auth/me`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer old-token');
    req.flush({});
  });

  it('does not leak the token to other origins or to SKIP_AUTH requests', () => {
    http.get('https://cdn.example.com/x.json').subscribe();
    http.post(`${BASE}/auth/refresh`, {}, { context: skipAuth() }).subscribe();

    expect(
      backend.expectOne('https://cdn.example.com/x.json').request.headers.has('Authorization'),
    ).toBeFalse();
    expect(
      backend.expectOne(`${BASE}/auth/refresh`).request.headers.has('Authorization'),
    ).toBeFalse();
  });

  it('sends no Authorization header when signed out', () => {
    token.set(null);
    http.get(`${BASE}/events`).subscribe();

    expect(backend.expectOne(`${BASE}/events`).request.headers.has('Authorization')).toBeFalse();
  });

  it('refreshes once on TOKEN_EXPIRED and replays the request with the new token', () => {
    let body: unknown;
    http.get(`${BASE}/auth/me`).subscribe((value) => (body = value));

    backend
      .expectOne(`${BASE}/auth/me`)
      .flush(expired, { status: 401, statusText: 'Unauthorized' });
    expect(refreshSession).toHaveBeenCalledTimes(1);

    refreshes[0].next('new-token');
    const retry = backend.expectOne(`${BASE}/auth/me`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
    retry.flush({ ok: true });

    expect(body).toEqual({ ok: true });
  });

  it('does not refresh for other errors', () => {
    let received: ApiError | undefined;
    http.get(`${BASE}/users/1`).subscribe({ error: (e: ApiError) => (received = e) });

    backend
      .expectOne(`${BASE}/users/1`)
      .flush(
        { success: false, error: { code: 'FORBIDDEN', message: 'no' } },
        { status: 403, statusText: 'Forbidden' },
      );

    expect(refreshSession).not.toHaveBeenCalled();
    expect(received?.code).toBe('FORBIDDEN');
  });

  it('sends the user to login with a return URL when the refresh fails', () => {
    refreshSession.and.returnValue(
      throwError(() => new ApiError('REFRESH_TOKEN_REUSED', 'reused', 401)),
    );
    let received: ApiError | undefined;
    http.get(`${BASE}/auth/me`).subscribe({ error: (e: ApiError) => (received = e) });

    backend
      .expectOne(`${BASE}/auth/me`)
      .flush(expired, { status: 401, statusText: 'Unauthorized' });

    expect(received?.code).toBe('REFRESH_TOKEN_REUSED');
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { returnUrl: '/account' },
    });
  });

  it('does not loop when the replayed request fails again', () => {
    let received: ApiError | undefined;
    http.get(`${BASE}/auth/me`).subscribe({ error: (e: ApiError) => (received = e) });

    backend
      .expectOne(`${BASE}/auth/me`)
      .flush(expired, { status: 401, statusText: 'Unauthorized' });
    refreshes[0].next('new-token');
    backend
      .expectOne(`${BASE}/auth/me`)
      .flush(expired, { status: 401, statusText: 'Unauthorized' });

    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(received?.code).toBe('TOKEN_EXPIRED');
  });
});
