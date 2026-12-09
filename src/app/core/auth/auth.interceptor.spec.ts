import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../config/api.config';
import { apiErrorInterceptor } from '../http/interceptors/api-error.interceptor';
import { authInterceptor } from './auth.interceptor';
import { authResponse, envelope, failure } from '../../../testing/auth-fixtures';
import { AuthStore } from './auth.store';

const BASE = 'http://api.test/api/v1';
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let store: AuthStore;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(AuthStore);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => backend.verify());

  function signIn(token = 'access-1'): void {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse(token)));
  }

  it('attaches the bearer token to API calls', () => {
    signIn();
    http.get(`${BASE}/auth/me`).subscribe();

    const req = backend.expectOne(`${BASE}/auth/me`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
    req.flush({});
  });

  it('never sends the token to other hosts', () => {
    signIn();
    http.get('https://cdn.example.com/logo.svg').subscribe();

    const req = backend.expectOne('https://cdn.example.com/logo.svg');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('sends anonymous requests without a header', () => {
    http.get(`${BASE}/health/live`).subscribe();

    const req = backend.expectOne(`${BASE}/health/live`);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('refreshes once and replays the request when the token expired', () => {
    signIn('old');
    let body: unknown;
    http.get(`${BASE}/auth/me`).subscribe((value) => (body = value));

    backend.expectOne(`${BASE}/auth/me`).flush(failure('TOKEN_EXPIRED'), unauthorized);
    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('new')));
    const retry = backend.expectOne(`${BASE}/auth/me`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush({ ok: true });

    expect(body).toEqual({ ok: true });
  });

  it('uses a single refresh for several expired requests', () => {
    signIn('old');
    http.get(`${BASE}/a`).subscribe();
    http.get(`${BASE}/b`).subscribe();

    backend.expectOne(`${BASE}/a`).flush(failure('TOKEN_EXPIRED'), unauthorized);
    backend.expectOne(`${BASE}/b`).flush(failure('TOKEN_EXPIRED'), unauthorized);
    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('new')));

    backend.expectOne(`${BASE}/a`).flush({});
    backend.expectOne(`${BASE}/b`).flush({});
  });

  it('does not retry a request twice', () => {
    signIn('old');
    let error: unknown;
    http.get(`${BASE}/auth/me`).subscribe({ error: (e: unknown) => (error = e) });

    backend.expectOne(`${BASE}/auth/me`).flush(failure('TOKEN_EXPIRED'), unauthorized);
    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('new')));
    backend.expectOne(`${BASE}/auth/me`).flush(failure('TOKEN_EXPIRED'), unauthorized);

    expect(error).toEqual(jasmine.objectContaining({ code: 'TOKEN_EXPIRED' }));
  });

  it('sends the user to login when the refresh fails', () => {
    signIn('old');
    let error: unknown;
    http.get(`${BASE}/auth/me`).subscribe({ error: (e: unknown) => (error = e) });

    backend.expectOne(`${BASE}/auth/me`).flush(failure('TOKEN_EXPIRED'), unauthorized);
    backend.expectOne(`${BASE}/auth/refresh`).flush(failure('REFRESH_TOKEN_REUSED'), unauthorized);

    expect(error).toEqual(jasmine.objectContaining({ code: 'REFRESH_TOKEN_REUSED' }));
    expect(store.status()).toBe('anonymous');
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], jasmine.any(Object));
  });

  it('passes other errors straight through', () => {
    signIn();
    let error: unknown;
    http.get(`${BASE}/x`).subscribe({ error: (e: unknown) => (error = e) });

    backend
      .expectOne(`${BASE}/x`)
      .flush(failure('FORBIDDEN'), { status: 403, statusText: 'Forbidden' });

    expect(error).toEqual(jasmine.objectContaining({ code: 'FORBIDDEN' }));
  });
});
