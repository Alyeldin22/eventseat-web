import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../config/api.config';
import { SKIP_AUTH } from './auth-http-context';
import { AuthApi } from './auth.api';

const BASE = 'http://api.test/api/v1';

describe('AuthApi', () => {
  let api: AuthApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_BASE_URL, useValue: BASE },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(AuthApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('logs in with credentials and skips the auth interceptor', () => {
    api.login({ email: 'a@b.co', password: 'x' }).subscribe();

    const req = backend.expectOne(`${BASE}/auth/login`);
    expect(req.request.withCredentials).toBeTrue();
    expect(req.request.context.get(SKIP_AUTH)).toBeTrue();
    expect(req.request.body).toEqual({ email: 'a@b.co', password: 'x' });
    req.flush({ success: true, data: {} });
  });

  it('sends the CSRF header with cookie-authenticated calls', () => {
    api.refresh().subscribe();
    api.logout().subscribe();

    for (const path of ['refresh', 'logout']) {
      const req = backend.expectOne(`${BASE}/auth/${path}`);
      expect(req.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
      expect(req.request.withCredentials).toBeTrue();
      req.flush({ success: true, data: {} });
    }
  });

  it('lets the interceptor authenticate logout-all and me', () => {
    api.logoutEverywhere().subscribe();
    api.me().subscribe();

    const logoutAll = backend.expectOne(`${BASE}/auth/logout-all`);
    expect(logoutAll.request.context.get(SKIP_AUTH)).toBeFalse();
    logoutAll.flush({ success: true, data: { signedOut: true, sessionsRevoked: 1 } });
    backend.expectOne(`${BASE}/auth/me`).flush({ success: true, data: { user: {} } });
  });
});
