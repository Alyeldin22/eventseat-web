import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api.config';
import { apiErrorInterceptor } from '../http/interceptors/api-error.interceptor';
import { authResponse, envelope } from '../../../testing/auth-fixtures';
import { AuthStore } from './auth.store';

const BASE = 'http://api.test/api/v1';

describe('AuthStore', () => {
  let store: AuthStore;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(AuthStore);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('starts in the unknown state', () => {
    expect(store.status()).toBe('unknown');
    expect(store.isAuthenticated()).toBeFalse();
  });

  it('logs in with credentials and keeps the token in memory', () => {
    store.login({ email: 'aly@example.com', password: 'Secret123' }).subscribe();

    const req = backend.expectOne(`${BASE}/auth/login`);
    expect(req.request.withCredentials).toBeTrue();
    expect(req.request.body).toEqual({ email: 'aly@example.com', password: 'Secret123' });
    req.flush(envelope(authResponse()));

    expect(store.status()).toBe('authenticated');
    expect(store.user()?.email).toBe('aly@example.com');
    expect(store.accessToken()).toBe('access-1');
    expect(localStorage.getItem('access-1')).toBeNull();
  });

  it('shares one refresh request between concurrent callers', () => {
    const tokens: string[] = [];
    store.refresh().subscribe((t) => tokens.push(t));
    store.refresh().subscribe((t) => tokens.push(t));

    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('access-2')));

    expect(tokens).toEqual(['access-2', 'access-2']);
  });

  it('starts a new refresh once the previous one finished', () => {
    store.refresh().subscribe();
    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('a')));

    store.refresh().subscribe();
    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse('b')));

    expect(store.accessToken()).toBe('b');
  });

  it('restores the session from the refresh cookie', () => {
    let restored: boolean | undefined;
    store.restoreSession().subscribe((value) => (restored = value));

    backend.expectOne(`${BASE}/auth/refresh`).flush(envelope(authResponse()));

    expect(restored).toBeTrue();
    expect(store.isAuthenticated()).toBeTrue();
  });

  it('becomes anonymous when there is no session to restore', () => {
    let restored: boolean | undefined;
    store.restoreSession().subscribe((value) => (restored = value));

    backend
      .expectOne(`${BASE}/auth/refresh`)
      .flush(
        { success: false, error: { code: 'INVALID_TOKEN', message: 'missing' } },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(restored).toBeFalse();
    expect(store.status()).toBe('anonymous');
  });

  it('clears the session on logout even if the call fails', () => {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse()));

    store.logout().subscribe();
    backend.expectOne(`${BASE}/auth/logout`).error(new ProgressEvent('error'), { status: 0 });

    expect(store.status()).toBe('anonymous');
    expect(store.accessToken()).toBeNull();
  });

  it('checks roles', () => {
    store.login({ email: 'a@b.co', password: 'x' }).subscribe();
    backend.expectOne(`${BASE}/auth/login`).flush(envelope(authResponse('t', 'ORGANIZER')));

    expect(store.hasRole('ORGANIZER')).toBeTrue();
    expect(store.hasRole('ADMIN', 'ORGANIZER')).toBeTrue();
    expect(store.hasRole('ADMIN')).toBeFalse();
  });
});
