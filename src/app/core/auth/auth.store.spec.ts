import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ApiError } from '../http/api-error';
import { AuthApi } from './auth.api';
import { type AuthSessionResponse, type User } from './auth.models';
import { AuthStore } from './auth.store';

const alice: User = {
  id: 'u1',
  email: 'alice@example.com',
  name: 'Alice',
  role: 'ORGANIZER',
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
};

const session = (token = 'access-1'): AuthSessionResponse => ({
  user: alice,
  accessToken: token,
  accessTokenExpiresAt: '2026-12-08T10:15:00.000Z',
});

describe('AuthStore', () => {
  let store: AuthStore;
  let api: jasmine.SpyObj<AuthApi>;

  beforeEach(() => {
    api = jasmine.createSpyObj<AuthApi>('AuthApi', [
      'login',
      'register',
      'refresh',
      'logout',
      'logoutEverywhere',
      'me',
    ]);
    TestBed.configureTestingModule({ providers: [{ provide: AuthApi, useValue: api }] });
    store = TestBed.inject(AuthStore);
  });

  it('starts in the unknown state', () => {
    expect(store.status()).toBe('unknown');
    expect(store.isAuthenticated()).toBeFalse();
    expect(store.accessToken()).toBeNull();
  });

  it('stores the user and access token after login', () => {
    api.login.and.returnValue(of(session()));
    let user: User | undefined;

    store.login({ email: alice.email, password: 'Passw0rd' }).subscribe((u) => (user = u));

    expect(user).toEqual(alice);
    expect(store.isAuthenticated()).toBeTrue();
    expect(store.accessToken()).toBe('access-1');
    expect(store.role()).toBe('ORGANIZER');
  });

  it('checks roles', () => {
    api.register.and.returnValue(of(session()));
    store
      .register({ name: 'Alice', email: alice.email, password: 'Passw0rd', role: 'ORGANIZER' })
      .subscribe();

    expect(store.hasRole('ORGANIZER', 'ADMIN')).toBeTrue();
    expect(store.hasRole('ADMIN')).toBeFalse();
  });

  describe('restoreSession', () => {
    it('resumes the session from the refresh cookie', () => {
      api.refresh.and.returnValue(of(session('restored')));
      let restored: boolean | undefined;

      store.restoreSession().subscribe((value) => (restored = value));

      expect(restored).toBeTrue();
      expect(store.accessToken()).toBe('restored');
    });

    it('falls back to anonymous without a message on a first visit', () => {
      api.refresh.and.returnValue(
        throwError(() => new ApiError('TOKEN_INVALID', 'Refresh token is missing', 401)),
      );
      let restored: boolean | undefined;

      store.restoreSession().subscribe((value) => (restored = value));

      expect(restored).toBeFalse();
      expect(store.status()).toBe('anonymous');
      expect(store.endedReasonKey()).toBeNull();
    });
  });

  describe('whenResolved', () => {
    it('waits until the first session check finishes', () => {
      const response = new Subject<AuthSessionResponse>();
      api.refresh.and.returnValue(response);
      const seen: string[] = [];

      store.whenResolved().subscribe((status) => seen.push(status));
      store.restoreSession().subscribe();
      expect(seen).toEqual([]);

      response.next(session());
      response.complete();
      expect(seen).toEqual(['authenticated']);
    });
  });

  describe('refreshSession', () => {
    it('shares one HTTP call between concurrent callers (single flight)', () => {
      const response = new Subject<AuthSessionResponse>();
      api.refresh.and.returnValue(response);
      const tokens: string[] = [];

      store.refreshSession().subscribe((t) => tokens.push(t));
      store.refreshSession().subscribe((t) => tokens.push(t));
      response.next(session('fresh'));
      response.complete();

      expect(api.refresh).toHaveBeenCalledTimes(1);
      expect(tokens).toEqual(['fresh', 'fresh']);
    });

    it('starts a new call once the previous one finished', () => {
      api.refresh.and.returnValues(of(session('a')), of(session('b')));

      store.refreshSession().subscribe();
      store.refreshSession().subscribe();

      expect(api.refresh).toHaveBeenCalledTimes(2);
      expect(store.accessToken()).toBe('b');
    });

    it('ends an active session with a reason when the refresh fails', () => {
      api.login.and.returnValue(of(session()));
      store.login({ email: alice.email, password: 'x' }).subscribe();
      api.refresh.and.returnValue(
        throwError(() => new ApiError('REFRESH_TOKEN_REUSED', 'reused', 401)),
      );

      store.refreshSession().subscribe({ error: () => undefined });

      expect(store.status()).toBe('anonymous');
      expect(store.user()).toBeNull();
      expect(store.endedReasonKey()).toBe('errors.REFRESH_TOKEN_REUSED');
    });

    it('uses a generic "session expired" message for other failures', () => {
      api.login.and.returnValue(of(session()));
      store.login({ email: alice.email, password: 'x' }).subscribe();
      api.refresh.and.returnValue(throwError(() => new ApiError('TOKEN_EXPIRED', 'expired', 401)));

      store.refreshSession().subscribe({ error: () => undefined });

      expect(store.endedReasonKey()).toBe('auth.sessionExpired');
    });
  });

  describe('logout', () => {
    beforeEach(() => {
      api.login.and.returnValue(of(session()));
      store.login({ email: alice.email, password: 'x' }).subscribe();
    });

    it('clears the session', () => {
      api.logout.and.returnValue(of({ signedOut: true as const }));

      store.logout().subscribe();

      expect(store.status()).toBe('anonymous');
      expect(store.accessToken()).toBeNull();
    });

    it('still signs out locally when the API is unreachable', () => {
      api.logout.and.returnValue(throwError(() => new ApiError('NETWORK_ERROR', 'offline', 0)));

      store.logout().subscribe();

      expect(store.isAuthenticated()).toBeFalse();
    });

    it('reports how many sessions were revoked everywhere', () => {
      api.logoutEverywhere.and.returnValue(of({ signedOut: true as const, sessionsRevoked: 3 }));
      let count: number | undefined;

      store.logoutEverywhere().subscribe((n) => (count = n));

      expect(count).toBe(3);
      expect(store.isAuthenticated()).toBeFalse();
      expect(store.endedReasonKey()).toBe('auth.account.signedOutEverywhere');
    });
  });
});
